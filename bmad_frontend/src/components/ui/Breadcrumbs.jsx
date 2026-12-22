import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbPage, 
  BreadcrumbSeparator 
} from './breadcrumb';
import { ChevronRight, Home } from 'lucide-react';

const Breadcrumbs = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  // Mapping of routes to specific names as requested by the user
  const routeLabels = {
    chat: 'Chat',
    agents: 'Agents',
    workflows: 'Workflows',
    monitor: 'Monitor',
    mcp: 'MCP',
    settings: 'Settings',
    provider: 'Provider',
    configuration: 'Configuration',
    mcp_endpoints: 'MCP Endpoints',
    history: 'History'
  };

  return (
    <Breadcrumb className="hidden sm:block">
      <BreadcrumbList className="flex items-center gap-1">
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/chat" className="flex items-center gap-1.5 app-text-metadata opacity-60 hover:opacity-100 transition-all">
              <Home className="w-3.5 h-3.5" />
              SureAi
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        
        {pathnames.length > 0 && <BreadcrumbSeparator className="opacity-20" />}

        {pathnames.map((value, index) => {
          const last = index === pathnames.length - 1;
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          
          // Map to custom labels or capitalize the path if not found
          const label = routeLabels[value] || value.charAt(0).toUpperCase() + value.slice(1);

          return (
            <React.Fragment key={to}>
              <BreadcrumbItem>
                {last ? (
                  <BreadcrumbPage className="app-text-technical text-primary">
                    {label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={to} className="app-text-metadata opacity-40 hover:opacity-100 transition-all">
                      {label}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!last && <BreadcrumbSeparator className="opacity-20" />}
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
};

export default Breadcrumbs;
