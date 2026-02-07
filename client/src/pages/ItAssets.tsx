import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Search, Monitor, HardDrive, Package, Filter, History, Tag, AlertCircle } from "lucide-react";
import { format } from "date-fns";

type Asset = {
  id: number;
  assetTag: string;
  serialNumber: string | null;
  name: string;
  assetType: string;
  manufacturer: string | null;
  model: string | null;
  status: string;
  condition: string | null;
  siteId: number | null;
  roomId: number | null;
  assignedToUserId: number | null;
  assignedToStudentId: number | null;
  purchaseDate: string | null;
  purchaseCost: string | null;
  warrantyExpiration: string | null;
  notes: string | null;
  parentAssetId: number | null;
  createdAt: string;
  updatedAt: string;
};

type TimelineEvent = {
  id: number;
  assetId: number;
  eventType: string;
  description: string | null;
  performedByName: string | null;
  createdAt: string;
};

const statusColors: Record<string, string> = {
  available: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  deployed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  in_repair: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  retired: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
  lost: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  disposed: "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200",
  in_transit: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  surplus: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
};

const typeIcons: Record<string, typeof Monitor> = {
  chromebook: Monitor,
  laptop: Monitor,
  desktop: HardDrive,
  ipad: Monitor,
  projector: Monitor,
};

export default function ItAssets() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [assetTag, setAssetTag] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [name, setName] = useState("");
  const [assetType, setAssetType] = useState("chromebook");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [notes, setNotes] = useState("");

  const { data: assets = [], isLoading, isError } = useQuery<Asset[]>({
    queryKey: ["/api/it/assets"],
  });

  const { data: timeline = [] } = useQuery<TimelineEvent[]>({
    queryKey: [`/api/it/assets/${selectedAsset?.id}/timeline`],
    enabled: !!selectedAsset,
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/assets", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/assets"] });
      setCreateOpen(false);
      setAssetTag("");
      setSerialNumber("");
      setName("");
      setAssetType("chromebook");
      setManufacturer("");
      setModel("");
      setNotes("");
      toast({ title: "Asset created successfully" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const res = await apiRequest("PATCH", `/api/it/assets/${id}`, data);
      return res.json();
    },
    onSuccess: (updated: Asset) => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/assets"] });
      setSelectedAsset(updated);
      toast({ title: "Asset updated" });
    },
  });

  const filteredAssets = assets.filter((a) => {
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    if (filterType !== "all" && a.assetType !== filterType) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!a.name.toLowerCase().includes(q) && !a.assetTag.toLowerCase().includes(q) && !(a.serialNumber || "").toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const deployedCount = assets.filter((a) => a.status === "deployed").length;
  const availableCount = assets.filter((a) => a.status === "available").length;
  const repairCount = assets.filter((a) => a.status === "in_repair").length;

  if (selectedAsset) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="ghost" onClick={() => setSelectedAsset(null)} data-testid="button-back-assets">Back to Assets</Button>
            <span className="text-muted-foreground">/</span>
            <span className="font-semibold">{selectedAsset.assetTag}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <CardTitle className="text-xl" data-testid="text-asset-name">{selectedAsset.name}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        <Tag className="h-3 w-3 inline mr-1" />{selectedAsset.assetTag}
                        {selectedAsset.serialNumber && <span className="ml-3">S/N: {selectedAsset.serialNumber}</span>}
                      </p>
                    </div>
                    <Badge className={statusColors[selectedAsset.status] || ""}>{selectedAsset.status.replace(/_/g, " ")}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Type</label>
                      <p className="text-sm capitalize">{selectedAsset.assetType.replace(/_/g, " ")}</p>
                    </div>
                    {selectedAsset.manufacturer && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Manufacturer</label>
                        <p className="text-sm">{selectedAsset.manufacturer}</p>
                      </div>
                    )}
                    {selectedAsset.model && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Model</label>
                        <p className="text-sm">{selectedAsset.model}</p>
                      </div>
                    )}
                    {selectedAsset.purchaseCost && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Purchase Cost</label>
                        <p className="text-sm">${selectedAsset.purchaseCost}</p>
                      </div>
                    )}
                    {selectedAsset.warrantyExpiration && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Warranty Expiration</label>
                        <p className="text-sm">{format(new Date(selectedAsset.warrantyExpiration), "MMM d, yyyy")}</p>
                      </div>
                    )}
                    {selectedAsset.condition && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Condition</label>
                        <p className="text-sm capitalize">{selectedAsset.condition}</p>
                      </div>
                    )}
                  </div>
                  {selectedAsset.notes && (
                    <div className="mt-4">
                      <label className="text-sm font-medium text-muted-foreground">Notes</label>
                      <p className="text-sm whitespace-pre-wrap">{selectedAsset.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {timeline.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No history recorded yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {timeline.map((event) => (
                        <div key={event.id} className="flex gap-3 pb-3 border-b last:border-0">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className="text-xs">{event.eventType}</Badge>
                              <span className="text-xs text-muted-foreground">{format(new Date(event.createdAt), "MMM d, h:mm a")}</span>
                              {event.performedByName && <span className="text-xs text-muted-foreground">by {event.performedByName}</span>}
                            </div>
                            {event.description && <p className="text-sm mt-1">{event.description}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Manage</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Status</label>
                    <Select value={selectedAsset.status} onValueChange={(val) => updateMutation.mutate({ id: selectedAsset.id, data: { status: val } })}>
                      <SelectTrigger data-testid="select-asset-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="available">Available</SelectItem>
                        <SelectItem value="deployed">Deployed</SelectItem>
                        <SelectItem value="in_repair">In Repair</SelectItem>
                        <SelectItem value="in_transit">In Transit</SelectItem>
                        <SelectItem value="surplus">Surplus</SelectItem>
                        <SelectItem value="retired">Retired</SelectItem>
                        <SelectItem value="lost">Lost</SelectItem>
                        <SelectItem value="disposed">Disposed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Asset Management</h1>
            <p className="text-muted-foreground mt-1">Track and manage all district technology assets</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-asset">
                <Plus className="h-4 w-4 mr-2" />
                Add Asset
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Asset</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Asset Tag</label>
                    <Input value={assetTag} onChange={(e) => setAssetTag(e.target.value)} placeholder="PRJUSD-00001" data-testid="input-asset-tag" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Serial Number</label>
                    <Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="Optional" data-testid="input-serial-number" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Name</label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Device name" data-testid="input-asset-name" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Type</label>
                    <Select value={assetType} onValueChange={setAssetType}>
                      <SelectTrigger data-testid="select-asset-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="chromebook">Chromebook</SelectItem>
                        <SelectItem value="laptop">Laptop</SelectItem>
                        <SelectItem value="desktop">Desktop</SelectItem>
                        <SelectItem value="ipad">iPad</SelectItem>
                        <SelectItem value="projector">Projector</SelectItem>
                        <SelectItem value="printer">Printer</SelectItem>
                        <SelectItem value="network_equipment">Network Equipment</SelectItem>
                        <SelectItem value="peripheral">Peripheral</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Manufacturer</label>
                    <Input value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} placeholder="e.g., Dell" data-testid="input-manufacturer" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Model</label>
                  <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g., Chromebook 3100" data-testid="input-model" />
                </div>
                <div>
                  <label className="text-sm font-medium">Notes</label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} data-testid="input-asset-notes" />
                </div>
                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate({ assetTag, serialNumber: serialNumber || null, name, assetType, manufacturer: manufacturer || null, model: model || null, notes: notes || null })}
                  disabled={!assetTag.trim() || !name.trim() || createMutation.isPending}
                  data-testid="button-submit-asset"
                >
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Add Asset
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900">
                  <Monitor className="h-5 w-5 text-blue-600 dark:text-blue-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-deployed-count">{deployedCount}</p>
                  <p className="text-sm text-muted-foreground">Deployed</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-green-100 dark:bg-green-900">
                  <Package className="h-5 w-5 text-green-600 dark:text-green-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-available-count">{availableCount}</p>
                  <p className="text-sm text-muted-foreground">Available</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-yellow-100 dark:bg-yellow-900">
                  <HardDrive className="h-5 w-5 text-yellow-600 dark:text-yellow-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-repair-count">{repairCount}</p>
                  <p className="text-sm text-muted-foreground">In Repair</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by name, tag, or serial..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" data-testid="input-search-assets" />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[160px]" data-testid="select-filter-asset-status">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="deployed">Deployed</SelectItem>
                  <SelectItem value="in_repair">In Repair</SelectItem>
                  <SelectItem value="retired">Retired</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[160px]" data-testid="select-filter-asset-type">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="chromebook">Chromebook</SelectItem>
                  <SelectItem value="laptop">Laptop</SelectItem>
                  <SelectItem value="desktop">Desktop</SelectItem>
                  <SelectItem value="ipad">iPad</SelectItem>
                  <SelectItem value="projector">Projector</SelectItem>
                  <SelectItem value="printer">Printer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : isError ? (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-3" />
                <p className="text-muted-foreground" data-testid="text-assets-error">Failed to load assets. Please try again.</p>
              </div>
            ) : filteredAssets.length === 0 ? (
              <div className="text-center py-8">
                <Monitor className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No assets found</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredAssets.map((asset) => {
                  const Icon = typeIcons[asset.assetType] || Package;
                  return (
                    <div
                      key={asset.id}
                      className="flex items-center gap-4 p-3 rounded-md hover-elevate cursor-pointer border"
                      onClick={() => setSelectedAsset(asset)}
                      data-testid={`asset-row-${asset.id}`}
                    >
                      <Icon className="h-5 w-5 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium truncate">{asset.name}</span>
                          <span className="text-xs text-muted-foreground font-mono">{asset.assetTag}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="text-xs text-muted-foreground capitalize">{asset.assetType.replace(/_/g, " ")}</span>
                          {asset.manufacturer && <span className="text-xs text-muted-foreground">{asset.manufacturer} {asset.model || ""}</span>}
                        </div>
                      </div>
                      <Badge className={statusColors[asset.status] || ""}>{asset.status.replace(/_/g, " ")}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
