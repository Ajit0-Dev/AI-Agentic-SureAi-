import logging
import sqlite3
from typing import Optional, List, Dict, Any
from surequoder.database import get_db_connection
from surequoder.llm.llm_provider import LLMProvider
from surequoder.llm.gemini_provider import GeminiProvider
from surequoder.config import GEMINI_API_KEY, GEMINI_MODEL

logger = logging.getLogger(__name__)

class LLMManager:
    """Manages LLM configurations and instantiates providers"""
    
    @staticmethod
    def rotate_key(current_key: str) -> bool:
        """
        Key rotation using llm_configs as single source of truth.

        Flow when current_key fails:
          a. Find the failing key's row in llm_configs → mark it is_exhausted=1
          b. Search llm_configs for another non-exhausted, enabled row with same provider
          c. Found one → set it as default → return True
          d. None found → return False → caller triggers provider rotation
        """
        logger.warning(f"🔄 Triggering key rotation for key ending in ...{current_key[-4:] if current_key else 'None'}")

        conn = None
        try:
            conn = get_db_connection()
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            # ── Step 1: Find and mark the failing key's row as exhausted ──
            cursor.execute(
                "SELECT id, provider_name FROM llm_configs WHERE api_key = ? LIMIT 1",
                (current_key,)
            )
            row = cursor.fetchone()

            if not row:
                logger.warning("❌ Failing key not in llm_configs. Cannot rotate.")
                return False

            failing_id = row['id']
            current_provider = row['provider_name'].strip().lower()

            # Mark failing key exhausted
            cursor.execute(
                "UPDATE llm_configs SET is_exhausted = 1, exhausted_at = CURRENT_TIMESTAMP, is_default = 0 WHERE id = ?",
                (failing_id,)
            )
            logger.info(f"✅ Key ...{current_key[-4:]} marked exhausted in llm_configs")

            # ── Step 2: Find next available key for same provider ──
            cursor.execute(
                """SELECT id, api_key FROM llm_configs
                   WHERE provider_name = ? AND is_exhausted = 0 AND enabled = 1 AND id != ?
                   ORDER BY priority ASC, id ASC LIMIT 1""",
                (current_provider, failing_id)
            )
            next_row = cursor.fetchone()

            if not next_row:
                logger.warning(f"❌ No available backup keys for provider '{current_provider}' in llm_configs.")
                conn.commit()
                return False

            next_id = next_row['id']
            next_key_last4 = next_row['api_key'][-4:] if next_row['api_key'] else '????'

            # ── Step 3: Set the new key as default ──
            cursor.execute("UPDATE llm_configs SET is_default = 0")
            cursor.execute("UPDATE llm_configs SET is_default = 1 WHERE id = ?", (next_id,))
            conn.commit()

            logger.info(f"✅ Rotated to new key ...{next_key_last4} for provider '{current_provider}'")
            return True

        except Exception as e:
            logger.error(f"❌ rotate_key failed unexpectedly: {e}")
            if conn:
                try:
                    conn.rollback()
                except Exception:
                    pass
            return False
        finally:
            if conn:
                conn.close()

    @staticmethod
    def rotate_provider() -> bool:
        """
        Switch to the next available provider in the priority list.
        Guards against infinite loops when only one provider is configured.
        Returns: True if switched to a DIFFERENT provider, False otherwise.
        """
        try:
            configs = LLMManager.get_ordered_configs()
            if not configs:
                logger.warning("No enabled LLM configs available for rotation")
                return False

            current_default = LLMManager.get_default_config()
            current_id = current_default['id'] if current_default else -1

            # Guard: only one config — cannot rotate to a different one
            if len(configs) == 1:
                logger.warning("⚠️ Only one LLM config available — provider rotation not possible")
                return False

            next_config = None
            found_current = False

            if current_id == -1:
                next_config = configs[0]
            else:
                for config in configs:
                    if config['id'] == current_id:
                        found_current = True
                        continue
                    if found_current:
                        next_config = config
                        break

                # Wrap around to first if current was last
                if not next_config:
                    next_config = configs[0]

            # Final guard: don't rotate back to the same config (single config wrap)
            if not next_config or next_config['id'] == current_id:
                logger.warning("⚠️ Provider rotation would result in same provider — skipping")
                return False

            logger.info(f"🔀 Rotating Provider: {current_default.get('provider_name') if current_default else 'None'} -> {next_config['provider_name']}")
            LLMManager.set_default(next_config['id'])
            return True

        except Exception as e:
            logger.error(f"Provider rotation failed: {e}")
            return False

    @staticmethod
    def reset_exhausted_keys() -> int:
        """
        Reset all exhausted key statuses in llm_configs.
        Also resets AppConfig.exhausted_keys for backward compatibility.
        Returns the number of keys that were reset.
        """
        conn = None
        reset_count = 0
        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            # Count how many are currently exhausted
            cursor.execute("SELECT COUNT(*) FROM llm_configs WHERE is_exhausted = 1")
            reset_count = cursor.fetchone()[0]

            # Clear exhausted flag for all rows
            cursor.execute(
                "UPDATE llm_configs SET is_exhausted = 0, exhausted_at = NULL WHERE is_exhausted = 1"
            )
            conn.commit()
            logger.info(f"✅ Reset {reset_count} exhausted key(s) in llm_configs")

            # Also reset AppConfig exhausted_keys for backward compat
            try:
                from src.models.app_config import AppConfig
                config = AppConfig.query.first()
                if config:
                    config.reset_exhausted_keys()
                    logger.info("✅ Reset exhausted keys in AppConfig")
            except Exception as ac_err:
                logger.warning(f"⚠️ Could not reset AppConfig exhausted keys (non-fatal): {ac_err}")

            return reset_count

        except Exception as e:
            logger.error(f"❌ reset_exhausted_keys failed: {e}")
            return 0
        finally:
            if conn:
                conn.close()

    @staticmethod
    def add_config(provider_name: str, api_key: str, model_name: str, base_url: Optional[str] = None, is_default: bool = False, priority: int = 10, enabled: bool = True) -> int:
        """Add a new LLM configuration"""
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            if is_default:
                # Unset previous default
                cursor.execute("UPDATE llm_configs SET is_default = 0")
            
            cursor.execute(
                "INSERT INTO llm_configs (provider_name, api_key, model_name, base_url, is_default, priority, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (provider_name, api_key, model_name, base_url, 1 if is_default else 0, priority, 1 if enabled else 0)
            )
            conn.commit()
            return cursor.lastrowid
        except sqlite3.Error as e:
            logger.error(f"Database error adding config: {e}")
            raise
        finally:
            conn.close()

    @staticmethod
    def get_configs() -> List[Dict[str, Any]]:
        """Get all LLM configurations"""
        conn = get_db_connection()
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        try:
            cursor.execute("SELECT * FROM llm_configs ORDER BY priority ASC, created_at DESC")
            rows = cursor.fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()
            
    @staticmethod
    def get_ordered_configs() -> List[Dict[str, Any]]:
        """Get enabled configs ordered by priority"""
        conn = get_db_connection()
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        try:
            cursor.execute("SELECT * FROM llm_configs WHERE enabled = 1 ORDER BY priority ASC")
            rows = cursor.fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()

    @staticmethod
    def set_default(config_id: int):
        """Set a specific config as default"""
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("UPDATE llm_configs SET is_default = 0")
            cursor.execute("UPDATE llm_configs SET is_default = 1 WHERE id = ?", (config_id,))
            conn.commit()
        finally:
            conn.close()

    @staticmethod
    def get_config(config_id: int) -> Optional[Dict[str, Any]]:
        """Get a specific LLM configuration"""
        conn = get_db_connection()
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        try:
            cursor.execute("SELECT * FROM llm_configs WHERE id = ?", (config_id,))
            row = cursor.fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    @staticmethod
    def update_config(config_id: int, provider_name: str = None, api_key: str = None, 
                     model_name: str = None, base_url: str = None, is_default: bool = None,
                     priority: int = None, enabled: bool = None) -> bool:
        """Update an existing LLM configuration"""
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            # Build query dynamically
            fields = []
            values = []
            if provider_name is not None:
                fields.append("provider_name = ?")
                values.append(provider_name)
            if api_key is not None:
                fields.append("api_key = ?")
                values.append(api_key)
            if model_name is not None:
                fields.append("model_name = ?")
                values.append(model_name)
            if base_url is not None:
                fields.append("base_url = ?")
                values.append(base_url)
            if priority is not None:
                fields.append("priority = ?")
                values.append(priority)
            if enabled is not None:
                fields.append("enabled = ?")
                values.append(1 if enabled else 0)
            
            if is_default:
                cursor.execute("UPDATE llm_configs SET is_default = 0")
                fields.append("is_default = 1")
            elif is_default is False:
                fields.append("is_default = 0")
            
            if fields:
                query = f"UPDATE llm_configs SET {', '.join(fields)} WHERE id = ?"
                values.append(config_id)
                cursor.execute(query, tuple(values))
                conn.commit()
                return cursor.rowcount > 0
                
            return True
        except sqlite3.Error as e:
            logger.error(f"Database error updating config: {e}")
            raise
        finally:
            conn.close()

    @staticmethod
    def reorder_configs(ordered_ids: List[int]) -> bool:
        """
        Update the priority of multiple configs based on the provided order.
        The first ID in the list gets priority 1, the second gets 2, etc.
        """
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            # Update priorities in a single transaction
            for index, config_id in enumerate(ordered_ids):
                priority = index + 1
                cursor.execute(
                    "UPDATE llm_configs SET priority = ? WHERE id = ?",
                    (priority, config_id)
                )
            conn.commit()
            return True
        except sqlite3.Error as e:
            logger.error(f"Database error reordering configs: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()

    @staticmethod
    def delete_config(config_id: int, cleanup_key: bool = False) -> bool:
        """Delete an LLM configuration and optionally cleanup the API key if unused elsewhere"""
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            # Get the config first to see which key it uses
            cursor.execute("SELECT api_key FROM llm_configs WHERE id = ?", (config_id,))
            row = cursor.fetchone()
            if not row:
                return False
            
            api_key = dict(row)['api_key']
            
            # Delete the config
            cursor.execute("DELETE FROM llm_configs WHERE id = ?", (config_id,))
            conn.commit()
            
            if cleanup_key and api_key:
                # Check if anyone else uses this key
                cursor.execute("SELECT COUNT(*) FROM llm_configs WHERE api_key = ?", (api_key,))
                count = cursor.fetchone()[0]
                
                if count == 0:
                    logger.info(f"Key ...{api_key[-4:]} is no longer used. Cleaning up from AppConfig.")
                    try:
                        from src.models.app_config import AppConfig
                        from src.models.user import db
                        
                        config = AppConfig.query.first()
                        if config:
                            keys = config.api_keys
                            if api_key in keys:
                                keys.remove(api_key)
                                config.api_keys = keys
                                
                                # Also remove from exhausted if present
                                exhausted = config.exhausted_keys
                                if api_key in exhausted:
                                    exhausted.remove(api_key)
                                    config.exhausted_keys = exhausted
                                
                                db.session.commit()
                                logger.info("✅ Key removed from AppConfig successfully")
                    except Exception as e:
                        logger.error(f"❌ Failed to cleanup key from AppConfig: {e}")

            return True
        finally:
            conn.close()

    @staticmethod
    def get_default_config() -> Optional[Dict[str, Any]]:
        """Get the default LLM configuration"""
        conn = None
        try:
            conn = get_db_connection()
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM llm_configs WHERE is_default = 1 LIMIT 1")
            row = cursor.fetchone()
            if row:
                return dict(row)
            return None
        except sqlite3.OperationalError:
            # Table might not exist yet (during startup)
            logger.warning("LLM config table not found, skipping DB config load")
            return None
        except Exception as e:
            logger.error(f"Error fetching default config: {e}")
            return None
        finally:
            if conn:
                conn.close()

    @staticmethod
    def get_client_by_config_id(config_id: int) -> LLMProvider:
        """Factory method to get an LLM provider for a specific config ID (user-selected provider/model)"""
        config = LLMManager.get_config(config_id)
        if not config:
            logger.warning(f"Config ID {config_id} not found, falling back to default")
            return LLMManager.get_llm_client()

        provider_name = config['provider_name'].lower()
        api_key = config['api_key']
        model_name = config['model_name']
        base_url = config.get('base_url')

        logger.info(f"Instantiating LLM Provider by config_id={config_id}: {provider_name} ({model_name})")

        if provider_name == 'gemini':
            return GeminiProvider(api_key=api_key, model_name=model_name)
        else:
            from surequoder.llm.openai_provider import OpenAIProvider
            return OpenAIProvider(
                api_key=api_key,
                model_name=model_name,
                base_url=base_url
            )

    @staticmethod
    def get_llm_client() -> LLMProvider:
        """Factory method to get the initialized LLM provider"""
        config = LLMManager.get_default_config()
        
        if not config:
            logger.warning("No default LLM config found in DB, attempting to pick highest priority enabled config")
            # Fallback: pick the first enabled config by priority
            configs = LLMManager.get_ordered_configs()
            if configs:
                config = configs[0]
                logger.info(f"📍 Auto-selected highest priority config as fallback: {config['provider_name']} ({config['model_name']})")
                # Optionally set it as default so future calls are faster
                LLMManager.set_default(config['id'])
            else:
                logger.error("No enabled LLM configs found in database")
                raise ValueError("First set provider. No active LLM provider configured.")
            
        provider_name = config['provider_name'].lower()
        api_key = config['api_key']
        model_name = config['model_name']
        base_url = config.get('base_url')  # Get optional base_url from DB
        
        logger.info(f"Instantiating LLM Provider: {provider_name} ({model_name})")
        
        if provider_name == 'gemini':
            return GeminiProvider(api_key=api_key, model_name=model_name)
            
        else:
            # Default to Generic handler for all OpenAI-compatible providers
            # e.g. openai, groq, deepseek, together, local-llm, etc.
            from surequoder.llm.openai_provider import OpenAIProvider
            return OpenAIProvider(
                api_key=api_key, 
                model_name=model_name,
                base_url=base_url
            )
    @staticmethod
    def sync_with_app_config(api_keys: List[Any]):
        """
        Synchronize API keys from AppConfig (UI) to llm_configs (Rotation DB).
        Used to ensure keys added in the UI are available for rotation.
        """
        if not api_keys:
            logger.warning("No API keys provided for sync")
            return

        logger.info(f"🔄 Synchronizing {len(api_keys)} keys with llm_configs...")
        
        conn = None
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            
            # 1. Get existing keys for 'gemini' in DB
            cursor.execute("SELECT api_key, id, is_exhausted FROM llm_configs WHERE provider_name = 'gemini'")
            existing_rows = cursor.fetchall()
            existing_map = {row['api_key']: row for row in existing_rows}
            
            new_count = 0
            
            # Normalize keys to a set of strings
            normalized_keys = []
            for item in api_keys:
                if isinstance(item, str):
                    key_str = item.strip()
                elif isinstance(item, dict):
                    # Handle UI objects like {"key": "...", "provider": "..."} or similar
                    key_str = (item.get('key') or item.get('api_key') or str(item)).strip()
                else:
                    key_str = str(item).strip()
                
                if key_str and key_str not in ["", "None", "null"]:
                    normalized_keys.append(key_str)

            for key in normalized_keys:
                if key in existing_map:
                    # Key exists - check if it's enabled (should be)
                    cursor.execute("UPDATE llm_configs SET enabled = 1 WHERE id = ?", (existing_map[key]['id'],))
                else:
                    # Add new key
                    cursor.execute(
                        """INSERT INTO llm_configs 
                           (provider_name, api_key, model_name, is_default, priority, enabled, is_exhausted) 
                           VALUES ('gemini', ?, 'gemini-2.5-flash', 0, 10, 1, 0)""",
                        (key,)
                    )
                    new_count += 1
            
            # 2. Deactivate/Remove keys that are no longer in the provided list
            provided_keys_set = set(normalized_keys)
            removed_count = 0
            for existing_key, row in existing_map.items():
                if existing_key not in provided_keys_set:
                    cursor.execute("DELETE FROM llm_configs WHERE id = ?", (row['id'],))
                    removed_count += 1
            
            conn.commit()
            logger.info(f"✅ Sync complete: {new_count} new keys added, {removed_count} keys removed.")
            
        except Exception as e:
            logger.error(f"❌ Failed to sync keys: {e}")
            if conn:
                conn.rollback()
        finally:
            if conn:
                conn.close()
