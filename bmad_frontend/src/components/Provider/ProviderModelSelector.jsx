import React, { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Loader2, Sparkles, ChevronDown } from 'lucide-react';

const ProviderModelSelector = ({
    providers,
    selectedProviderId,
    onProviderChange,
    isLoading = false,
    minimal = false
}) => {
    const [selectedProvider, setSelectedProvider] = useState(null);

    useEffect(() => {
        if (providers && providers.length > 0) {
            const provider = providers.find(p => p.id === parseInt(selectedProviderId));
            setSelectedProvider(provider);
        }
    }, [providers, selectedProviderId]);

    const handleProviderChange = (value) => {
        onProviderChange(value);
    };

    if (isLoading) {
        return (
            <div className="flex items-center gap-2 px-3 h-8 bg-background border rounded-full">
                <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                <span className="app-text-technical">Syncing...</span>
            </div>
        );
    }

    if (minimal) {
        return (
            <Select value={selectedProviderId?.toString()} onValueChange={handleProviderChange}>
                <SelectTrigger className="h-8 w-auto px-3 bg-secondary/30 hover:bg-secondary/60 border-none rounded-full transition-colors flex items-center gap-2 focus:ring-0 shadow-none group">
                    <Sparkles className={`w-3 h-3 ${selectedProviderId === 'auto' ? 'text-blue-500' : 'text-primary opacity-60'}`} />
                    <span className="app-text-metadata opacity-80 whitespace-nowrap">
                        {selectedProviderId === 'auto' ? 'Auto-Rotate' : (selectedProvider?.provider_name?.charAt(0).toUpperCase() + selectedProvider?.provider_name?.slice(1))}
                    </span>
                    <span className="app-text-metadata opacity-40">|</span>
                    <span className="app-text-metadata opacity-60 truncate max-w-[120px]">
                        {selectedProviderId === 'auto' ? 'Dynamic Model' : (selectedProvider?.model_name || 'Select')}
                    </span>
                    <ChevronDown className="w-3 h-3 opacity-40 group-hover:opacity-100 transition-opacity" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-border shadow-xl min-w-[200px]">
                    <SelectItem value="auto" className="rounded-xl mx-1 my-1">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-blue-500">System Default</span>
                            <Badge variant="outline" className="app-text-technical h-4 bg-blue-500/10 text-blue-500 border-blue-500/20">Auto</Badge>
                        </div>
                    </SelectItem>
                    {providers.map((provider) => (
                        <SelectItem key={provider.id} value={provider.id.toString()} className="rounded-xl mx-1 my-1">
                            <div className="flex items-center gap-2">
                                <span className="font-medium">{provider.provider_name.charAt(0).toUpperCase() + provider.provider_name.slice(1)}</span>
                                <span className="app-text-technical opacity-50">• {provider.model_name}</span>
                                {provider.is_default && <Badge variant="outline" className="app-text-technical px-1 h-4">Def</Badge>}
                            </div>
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        );
    }

    return (
        <div className="grid grid-cols-2 gap-4 w-full">
            <div className="space-y-2">
                <label className="app-text-label opacity-60">LLM Provider</label>
                <Select value={selectedProviderId?.toString()} onValueChange={handleProviderChange}>
                    <SelectTrigger className="w-full bg-background border-border rounded-xl">
                        <SelectValue placeholder="Select Provider" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                        <SelectItem value="auto">
                            <div className="flex items-center gap-2">
                                <span className="font-medium text-blue-500">System Default (Auto-Rotate)</span>
                                <Badge variant="outline" className="app-text-technical px-1 h-4 bg-blue-500/10 text-blue-500 border-blue-500/20">Auto</Badge>
                            </div>
                        </SelectItem>
                        {providers.map((provider) => (
                            <SelectItem key={provider.id} value={provider.id.toString()}>
                                <div className="flex items-center gap-2">
                                    <span>{provider.provider_name.charAt(0).toUpperCase() + provider.provider_name.slice(1)}</span>
                                    {provider.is_default && <Badge variant="outline" className="app-text-technical px-1 h-4">Default</Badge>}
                                </div>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <label className="app-text-label opacity-60">Model</label>
                <div className="h-10 px-3 py-2 rounded-xl border border-input bg-muted/50 text-sm flex items-center">
                    {selectedProvider ? selectedProvider.model_name : "Select a provider"}
                </div>
            </div>
        </div>
    );
};

export default ProviderModelSelector;
