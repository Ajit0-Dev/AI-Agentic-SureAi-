"""
Script to seed the FLF Code workflow in the database.
This script adds a new predefined workflow with the flf_code_gen agent and Gemini CLI as default.

This should be run once to add the workflow to the database, similar to how other predefined
workflows like 'io8 Default', 'io8 Plan', etc. are added.
"""
import sys
import os
import json
import uuid
from datetime import datetime
from pathlib import Path

# Add the backend directory to the path
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

def seed_flf_workflow():
    """Seed the FLF Code workflow in the database."""
    try:
        # Import Flask and database models
        from flask import Flask
        from src.models.user import db
        from src.models.workflow import Workflow
        
        # Create Flask app
        app = Flask(__name__)
        app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{backend_dir}/instance/app.db'
        app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
        
        # Initialize database
        db.init_app(app)
        
        with app.app_context():
            # Check if workflow already exists
            existing_workflow = Workflow.query.filter_by(name='FLF Code').first()
            if existing_workflow:
                print(f"✓ Workflow 'FLF Code' already exists with ID: {existing_workflow.id}")
                print("  Skipping creation.")
                return existing_workflow.id
            
            # Create the workflow
            workflow = Workflow(
                id=str(uuid.uuid4()),
                name='FLF Code',
                description='Generate code snippets for specialized data types using FLF Code Generator Agent',
                agent_sequence=json.dumps(['flf_code_gen']),
                agent_models=json.dumps([None]),  # Use default model
                agent_temperatures=json.dumps([None]),  # Use default temperature
                agent_clis=json.dumps(['gemini']),  # Use Gemini CLI
                is_default=False,
                is_active=True,
                created_by='system'
            )
            
            db.session.add(workflow)
            db.session.commit()
            
            print(f"✅ Successfully created workflow 'FLF Code'")
            print(f"   - ID: {workflow.id}")
            print(f"   - Agent: flf_code_gen")
            print(f"   - CLI: gemini")
            print(f"   - Description: {workflow.description}")
            
            return workflow.id
            
    except Exception as e:
        print(f"❌ Error seeding workflow: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == '__main__':
    print("=" * 60)
    print("FLF Code Workflow Seeder")
    print("=" * 60)
    workflow_id = seed_flf_workflow()
    print(f"\n🎉 Workflow seeding completed successfully!")
    print(f"   Workflow ID: {workflow_id}")
    print("=" * 60)
