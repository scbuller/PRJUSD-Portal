import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Monitor, Package, AlertCircle } from "lucide-react";

type Device = {
  id: number;
  name: string;
  assetTag: string | null;
  serialNumber: string | null;
  assetType: string | null;
  make: string | null;
  model: string | null;
  status: string | null;
};

const statusColors: Record<string, string> = {
  in_service: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  deployed: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  in_repair: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  retired: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300",
  lost: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  missing: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  surplus: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
};

function formatStatus(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function MyAssets() {
  const { data: devices = [], isLoading } = useQuery<Device[]>({
    queryKey: ["/api/devices/my"],
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">My Assets</h1>
          <p className="text-muted-foreground" data-testid="text-page-description">Devices currently assigned to you</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : devices.length === 0 ? (
          <Card data-testid="card-empty-state">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium" data-testid="text-empty-title">No Devices Assigned</h3>
              <p className="text-sm text-muted-foreground mt-1" data-testid="text-empty-description">
                You don't have any devices assigned to you at this time.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground" data-testid="text-device-count">
              {devices.length} device{devices.length !== 1 ? "s" : ""} assigned
            </p>
            {devices.map((device) => (
              <Card key={device.id} className="hover-elevate" data-testid={`card-device-${device.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-md bg-muted shrink-0">
                        <Monitor className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium" data-testid={`text-device-name-${device.id}`}>
                          {device.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
                          {device.assetTag && (
                            <span data-testid={`text-asset-tag-${device.id}`}>Tag: {device.assetTag}</span>
                          )}
                          {device.serialNumber && (
                            <span data-testid={`text-serial-${device.id}`}>SN: {device.serialNumber}</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
                          {device.assetType && (
                            <span data-testid={`text-type-${device.id}`}>{formatStatus(device.assetType)}</span>
                          )}
                          {(device.make || device.model) && (
                            <span data-testid={`text-make-model-${device.id}`}>
                              {[device.make, device.model].filter(Boolean).join(" ")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {device.status && (
                      <Badge
                        className={statusColors[device.status] || "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300"}
                        data-testid={`badge-status-${device.id}`}
                      >
                        {formatStatus(device.status)}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
