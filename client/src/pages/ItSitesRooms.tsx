import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Building2, DoorClosed, MapPin } from "lucide-react";

type ItSite = {
  id: number;
  name: string;
  shortCode: string | null;
  address: string | null;
  siteType: string | null;
  isActive: boolean;
  createdAt: string;
};

type ItRoom = {
  id: number;
  siteId: number;
  roomNumber: string;
  roomName: string | null;
  floor: string | null;
  building: string | null;
  roomType: string | null;
  capacity: number | null;
  hasProjector: boolean;
  hasSmartboard: boolean;
  isBookable: boolean;
  isActive: boolean;
  createdAt: string;
};

export default function ItSitesRooms() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [siteDialogOpen, setSiteDialogOpen] = useState(false);
  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [selectedSiteId, setSelectedSiteId] = useState<number | null>(null);

  const [siteName, setSiteName] = useState("");
  const [siteCode, setSiteCode] = useState("");
  const [siteAddress, setSiteAddress] = useState("");
  const [siteType, setSiteType] = useState("elementary");

  const [roomNumber, setRoomNumber] = useState("");
  const [roomName, setRoomName] = useState("");
  const [roomFloor, setRoomFloor] = useState("");
  const [roomBuilding, setRoomBuilding] = useState("");
  const [roomType, setRoomType] = useState("classroom");
  const [roomSiteId, setRoomSiteId] = useState("");

  const { data: sites = [], isLoading: sitesLoading, isError: sitesError } = useQuery<ItSite[]>({
    queryKey: ["/api/it/sites"],
  });

  const { data: rooms = [], isLoading: roomsLoading, isError: roomsError } = useQuery<ItRoom[]>({
    queryKey: ["/api/it/rooms"],
  });

  const createSiteMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/sites", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/sites"] });
      setSiteDialogOpen(false);
      setSiteName("");
      setSiteCode("");
      setSiteAddress("");
      toast({ title: "Site created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const createRoomMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/rooms", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/rooms"] });
      setRoomDialogOpen(false);
      setRoomNumber("");
      setRoomName("");
      setRoomFloor("");
      setRoomBuilding("");
      toast({ title: "Room created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filteredRooms = selectedSiteId ? rooms.filter((r) => r.siteId === selectedSiteId) : rooms;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Sites & Rooms</h1>
          <p className="text-muted-foreground mt-1">Manage district sites and room inventory</p>
        </div>

        <Tabs defaultValue="sites">
          <TabsList>
            <TabsTrigger value="sites" data-testid="tab-sites">Sites ({sites.length})</TabsTrigger>
            <TabsTrigger value="rooms" data-testid="tab-rooms">Rooms ({rooms.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="sites" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Dialog open={siteDialogOpen} onOpenChange={setSiteDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-site"><Plus className="h-4 w-4 mr-2" />Add Site</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Add Site</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="text-sm font-medium">Site Name</label>
                      <Input value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="e.g., Paso Robles High School" data-testid="input-site-name" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Short Code</label>
                        <Input value={siteCode} onChange={(e) => setSiteCode(e.target.value)} placeholder="e.g., PRHS" data-testid="input-site-code" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Type</label>
                        <Select value={siteType} onValueChange={setSiteType}>
                          <SelectTrigger data-testid="select-site-type"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="elementary">Elementary</SelectItem>
                            <SelectItem value="middle">Middle School</SelectItem>
                            <SelectItem value="high">High School</SelectItem>
                            <SelectItem value="continuation">Continuation</SelectItem>
                            <SelectItem value="district_office">District Office</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Address</label>
                      <Input value={siteAddress} onChange={(e) => setSiteAddress(e.target.value)} placeholder="Street address" data-testid="input-site-address" />
                    </div>
                    <Button className="w-full" onClick={() => createSiteMutation.mutate({ name: siteName, shortCode: siteCode || null, address: siteAddress || null, siteType })} disabled={!siteName.trim() || createSiteMutation.isPending} data-testid="button-submit-site">
                      {createSiteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add Site
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {sitesLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : sitesError ? (
              <Card><CardContent className="py-8 text-center"><Building2 className="h-12 w-12 mx-auto text-destructive mb-3" /><p className="text-muted-foreground" data-testid="text-sites-error">Failed to load sites. Please try again.</p></CardContent></Card>
            ) : sites.length === 0 ? (
              <Card><CardContent className="py-8 text-center"><Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No sites added yet</p></CardContent></Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {sites.map((site) => (
                  <Card key={site.id} className="hover-elevate cursor-pointer" onClick={() => setSelectedSiteId(site.id)} data-testid={`site-card-${site.id}`}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{site.name}</p>
                          {site.shortCode && <p className="text-sm text-muted-foreground font-mono">{site.shortCode}</p>}
                          {site.address && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><MapPin className="h-3 w-3" />{site.address}</p>}
                        </div>
                        <Badge variant={site.isActive ? "default" : "secondary"}>{site.isActive ? "Active" : "Inactive"}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">{rooms.filter((r) => r.siteId === site.id).length} rooms</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="rooms" className="space-y-4 mt-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <Select value={selectedSiteId?.toString() || "all"} onValueChange={(v) => setSelectedSiteId(v === "all" ? null : Number(v))}>
                <SelectTrigger className="w-[250px]" data-testid="select-filter-site">
                  <Building2 className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by site" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sites</SelectItem>
                  {sites.map((s) => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-room"><Plus className="h-4 w-4 mr-2" />Add Room</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Add Room</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="text-sm font-medium">Site</label>
                      <Select value={roomSiteId} onValueChange={setRoomSiteId}>
                        <SelectTrigger data-testid="select-room-site"><SelectValue placeholder="Select site" /></SelectTrigger>
                        <SelectContent>{sites.map((s) => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Room Number</label>
                        <Input value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="e.g., 101" data-testid="input-room-number" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Room Name</label>
                        <Input value={roomName} onChange={(e) => setRoomName(e.target.value)} placeholder="Optional" data-testid="input-room-name" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Building</label>
                        <Input value={roomBuilding} onChange={(e) => setRoomBuilding(e.target.value)} placeholder="Optional" data-testid="input-room-building" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Type</label>
                        <Select value={roomType} onValueChange={setRoomType}>
                          <SelectTrigger data-testid="select-room-type"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="classroom">Classroom</SelectItem>
                            <SelectItem value="lab">Lab</SelectItem>
                            <SelectItem value="office">Office</SelectItem>
                            <SelectItem value="library">Library</SelectItem>
                            <SelectItem value="gym">Gym</SelectItem>
                            <SelectItem value="cafeteria">Cafeteria</SelectItem>
                            <SelectItem value="storage">Storage</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button className="w-full" onClick={() => createRoomMutation.mutate({ siteId: Number(roomSiteId), roomNumber, roomName: roomName || null, floor: roomFloor || null, building: roomBuilding || null, roomType })} disabled={!roomSiteId || !roomNumber.trim() || createRoomMutation.isPending} data-testid="button-submit-room">
                      {createRoomMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add Room
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {roomsLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : roomsError ? (
              <Card><CardContent className="py-8 text-center"><DoorClosed className="h-12 w-12 mx-auto text-destructive mb-3" /><p className="text-muted-foreground" data-testid="text-rooms-error">Failed to load rooms. Please try again.</p></CardContent></Card>
            ) : filteredRooms.length === 0 ? (
              <Card><CardContent className="py-8 text-center"><DoorClosed className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No rooms found</p></CardContent></Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRooms.map((room) => {
                  const site = sites.find((s) => s.id === room.siteId);
                  return (
                    <Card key={room.id} data-testid={`room-card-${room.id}`}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold">Room {room.roomNumber}</p>
                            {room.roomName && <p className="text-sm text-muted-foreground">{room.roomName}</p>}
                            <p className="text-xs text-muted-foreground mt-1">{site?.name || "Unknown site"}</p>
                          </div>
                          <Badge variant="outline" className="text-xs capitalize">{room.roomType || "room"}</Badge>
                        </div>
                        <div className="flex gap-2 mt-3 flex-wrap">
                          {room.building && <Badge variant="secondary" className="text-xs">{room.building}</Badge>}
                          {room.hasProjector && <Badge variant="secondary" className="text-xs">Projector</Badge>}
                          {room.hasSmartboard && <Badge variant="secondary" className="text-xs">Smartboard</Badge>}
                          {room.isBookable && <Badge variant="secondary" className="text-xs">Bookable</Badge>}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
