import React from 'react';
import { 
  Server, 
  Settings, 
  Terminal, 
  Activity, 
  Globe 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

const MCPServerCard = ({ server, onSelect }) => {
    // Determine status color based on if it's connected (mock logic or from props)
    const isConnected = true; 
    
    return (
        <Card className="group relative bg-card/50 backdrop-blur-sm border-border/10 rounded-2xl overflow-hidden hover:bg-card/80 hover:border-primary/20 transition-all duration-500 shadow-sm hover:shadow-2xl hover:shadow-primary/5 cursor-pointer" onClick={() => onSelect(server)}>
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            
            <CardHeader className="p-6 pb-0">
                <div className="flex items-start justify-between">
                    <div className="p-3 rounded-xl bg-secondary/30 group-hover:bg-primary/10 transition-colors">
                        {server.type === 'sse' ? (
                            <Activity className="w-5 h-5 text-primary/70 group-hover:text-primary animate-pulse" />
                        ) : (
                            <Server className="w-5 h-5 text-primary/70 group-hover:text-primary" />
                        )}
                    </div>
                    <Badge variant="outline" className="border-border/10 app-text-technical px-2.5 py-1 rounded-full bg-secondary/10 group-hover:border-primary/20 text-muted-foreground">
                        {server.type || 'SSE'}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="p-6 pt-5 space-y-6">
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2 mb-1">
                        <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'} animate-pulse`} />
                        <span className="app-text-metadata opacity-60">Intelligence Node</span>
                    </div>
                    <CardTitle className="text-xl font-bold tracking-tight text-foreground truncate group-hover:text-primary transition-colors">
                        {server.name}
                    </CardTitle>
                </div>

                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-secondary/20 border border-border/10 group-hover:bg-secondary/30 transition-all shadow-inner">
                    <Globe className="w-4 h-4 text-muted-foreground/40" />
                    <span className="app-text-technical opacity-70 truncate flex-1">
                        {server.url.replace(/^https?:\/\//, '')}
                    </span>
                </div>

                <div className="flex flex-wrap gap-2">
                    {(server.keywords || 'general').split(',').slice(0, 3).map((kw, i) => (
                        <div key={i} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/5 border border-primary/10 app-text-technical text-primary/70 hover:bg-primary/10 transition-colors">
                            <Terminal className="w-3 h-3 opacity-50" />
                            {kw.trim()}
                        </div>
                    ))}
                </div>

                <div className="pt-3 flex items-center justify-between border-t border-border/5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex -space-x-2">
                           <div className="w-7 h-7 rounded-full bg-blue-500/10 border border-border/10 flex items-center justify-center backdrop-blur-sm">
                               <span className="app-text-technical text-blue-600">A</span>
                           </div>
                           <div className="w-7 h-7 rounded-full bg-emerald-500/10 border border-border/10 flex items-center justify-center backdrop-blur-sm">
                               <span className="app-text-technical text-emerald-600">M</span>
                           </div>
                        </div>
                        <span className="app-text-metadata opacity-50">Authorized</span>
                    </div>
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-10 px-5 rounded-xl app-text-metadata text-primary/60 hover:text-primary hover:bg-primary/5 transition-all"
                    >
                        Configure Unit
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default MCPServerCard;
