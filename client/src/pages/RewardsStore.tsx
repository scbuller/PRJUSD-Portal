import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useProfile } from "@/hooks/use-profile";
import { format } from "date-fns";
import type { Student } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Gift, ShoppingCart, Star, Plus, Award, Loader2 } from "lucide-react";

type RewardItem = {
  id: number;
  name: string;
  description: string | null;
  pointCost: number;
  category: string | null;
  quantityAvailable: number;
  createdAt: string | null;
};

type Redemption = {
  id: number;
  studentId: number;
  rewardId: number;
  pointsSpent: number;
  redeemedAt: string | null;
  student?: { firstName: string; lastName: string };
  reward?: { name: string };
};

type BalanceResponse = {
  balance: number;
};

export default function RewardsStore() {
  const [redeemDialogOpen, setRedeemDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedReward, setSelectedReward] = useState<RewardItem | null>(null);
  const [redeemStudentId, setRedeemStudentId] = useState("");
  const [filterStudentId, setFilterStudentId] = useState("");

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPointCost, setNewPointCost] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newQuantity, setNewQuantity] = useState("");

  const { toast } = useToast();
  const { data: profile } = useProfile();
  const isAdmin = profile?.role === "site_leader" || profile?.role === "district_admin";

  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: catalog, isLoading: catalogLoading } = useQuery<RewardItem[]>({
    queryKey: ["/api/rewards/catalog"],
  });

  const { data: redemptions, isLoading: redemptionsLoading } = useQuery<Redemption[]>({
    queryKey: ["/api/rewards/redemptions"],
  });

  const { data: balanceData } = useQuery<BalanceResponse>({
    queryKey: ["/api/rewards/balance", redeemStudentId],
    enabled: !!redeemStudentId,
  });

  const redeemMutation = useMutation({
    mutationFn: async (data: { studentId: number; rewardId: number }) => {
      const res = await apiRequest("POST", "/api/rewards/redemptions", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/catalog"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/balance"] });
      setRedeemDialogOpen(false);
      setSelectedReward(null);
      setRedeemStudentId("");
      toast({ title: "Reward Redeemed", description: "The reward has been successfully redeemed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to redeem reward.", variant: "destructive" });
    },
  });

  const addRewardMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; pointCost: number; category: string; quantityAvailable: number }) => {
      const res = await apiRequest("POST", "/api/rewards/catalog", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/catalog"] });
      setAddDialogOpen(false);
      setNewName("");
      setNewDescription("");
      setNewPointCost("");
      setNewCategory("");
      setNewQuantity("");
      toast({ title: "Reward Added", description: "New reward item has been added to the catalog." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add reward.", variant: "destructive" });
    },
  });

  const handleRedeem = () => {
    if (!selectedReward || !redeemStudentId) return;
    redeemMutation.mutate({
      studentId: Number(redeemStudentId),
      rewardId: selectedReward.id,
    });
  };

  const handleAddReward = () => {
    if (!newName || !newPointCost || !newQuantity) return;
    addRewardMutation.mutate({
      name: newName,
      description: newDescription,
      pointCost: Number(newPointCost),
      category: newCategory,
      quantityAvailable: Number(newQuantity),
    });
  };

  const openRedeemDialog = (reward: RewardItem) => {
    setSelectedReward(reward);
    setRedeemStudentId("");
    setRedeemDialogOpen(true);
  };

  const studentBalance = balanceData?.balance ?? 0;
  const insufficientBalance = selectedReward ? studentBalance < selectedReward.pointCost : false;

  const filteredRedemptions = filterStudentId && filterStudentId !== "all"
    ? redemptions?.filter((r) => String(r.studentId) === filterStudentId)
    : redemptions;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              Rewards Store
            </h1>
            <p className="text-muted-foreground">
              Manage PBIS rewards catalog and student redemptions.
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => setAddDialogOpen(true)} data-testid="button-add-reward">
              <Plus className="h-4 w-4 mr-2" />
              Add Reward
            </Button>
          )}
        </div>

        <Tabs defaultValue="catalog">
          <TabsList>
            <TabsTrigger value="catalog" data-testid="tab-catalog">
              <Gift className="h-4 w-4 mr-1" />
              Rewards Catalog
            </TabsTrigger>
            <TabsTrigger value="redemptions" data-testid="tab-redemptions">
              <ShoppingCart className="h-4 w-4 mr-1" />
              Redemption History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="catalog">
            {catalogLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <CardContent className="pt-6 space-y-3">
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-9 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : catalog?.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Gift className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    No rewards in the catalog yet. {isAdmin ? "Click \"Add Reward\" to get started!" : "Check back later."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {catalog?.map((reward) => (
                  <Card key={reward.id} data-testid={`card-reward-${reward.id}`}>
                    <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                      <div className="space-y-1">
                        <CardTitle className="text-base">{reward.name}</CardTitle>
                        {reward.category && (
                          <Badge variant="outline" className="text-xs">
                            {reward.category}
                          </Badge>
                        )}
                      </div>
                      <Award className="h-5 w-5 text-amber-500 shrink-0" />
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {reward.description && (
                        <p className="text-sm text-muted-foreground">{reward.description}</p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="secondary">
                          <Star className="h-3 w-3 mr-1" />
                          {reward.pointCost} points
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {reward.quantityAvailable} available
                        </span>
                      </div>
                      <Button
                        className="w-full"
                        variant="outline"
                        disabled={reward.quantityAvailable <= 0}
                        onClick={() => openRedeemDialog(reward)}
                        data-testid={`button-redeem-${reward.id}`}
                      >
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Redeem
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="redemptions">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap space-y-0">
                <CardTitle className="text-lg">Redemption History</CardTitle>
                <Select value={filterStudentId} onValueChange={setFilterStudentId}>
                  <SelectTrigger className="w-[220px]" data-testid="select-filter-student">
                    <SelectValue placeholder="Filter by student..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Students</SelectItem>
                    {students?.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.lastName}, {s.firstName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardHeader>
              <CardContent>
                {redemptionsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : filteredRedemptions?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No redemptions found.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Student</TableHead>
                        <TableHead>Reward</TableHead>
                        <TableHead className="text-right">Points Spent</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRedemptions?.map((r) => (
                        <TableRow key={r.id} data-testid={`row-redemption-${r.id}`}>
                          <TableCell className="text-sm text-muted-foreground">
                            {r.redeemedAt ? format(new Date(r.redeemedAt), "MMM d, yyyy") : "N/A"}
                          </TableCell>
                          <TableCell className="font-semibold">
                            {r.student ? `${r.student.lastName}, ${r.student.firstName}` : `Student #${r.studentId}`}
                          </TableCell>
                          <TableCell>
                            {r.reward?.name || `Reward #${r.rewardId}`}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant="secondary">
                              <Star className="h-3 w-3 mr-1" />
                              {r.pointsSpent}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={redeemDialogOpen} onOpenChange={setRedeemDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Redeem Reward</DialogTitle>
            </DialogHeader>
            {selectedReward && (
              <div className="space-y-4 pt-2">
                <Card>
                  <CardContent className="pt-4 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{selectedReward.name}</span>
                      <Badge variant="secondary">
                        <Star className="h-3 w-3 mr-1" />
                        {selectedReward.pointCost} points
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  <Label>Student</Label>
                  <Select value={redeemStudentId} onValueChange={setRedeemStudentId}>
                    <SelectTrigger data-testid="select-redeem-student">
                      <SelectValue placeholder="Select a student..." />
                    </SelectTrigger>
                    <SelectContent>
                      {students?.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.lastName}, {s.firstName} (Grade {s.grade})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {redeemStudentId && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">
                    <span className="text-sm text-muted-foreground">Current Balance</span>
                    <Badge variant={insufficientBalance ? "destructive" : "secondary"}>
                      <Star className="h-3 w-3 mr-1" />
                      {studentBalance} points
                    </Badge>
                  </div>
                )}

                {redeemStudentId && insufficientBalance && (
                  <p className="text-sm text-destructive">
                    Insufficient point balance to redeem this reward.
                  </p>
                )}

                <Button
                  className="w-full"
                  onClick={handleRedeem}
                  disabled={!redeemStudentId || insufficientBalance || redeemMutation.isPending}
                  data-testid="button-submit-redeem"
                >
                  {redeemMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ShoppingCart className="h-4 w-4 mr-2" />
                  )}
                  Redeem Reward
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Reward</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Reward name"
                  data-testid="input-reward-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Reward description"
                  data-testid="input-reward-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Point Cost</Label>
                <Input
                  type="number"
                  min="1"
                  value={newPointCost}
                  onChange={(e) => setNewPointCost(e.target.value)}
                  placeholder="Points required"
                  data-testid="input-reward-cost"
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="e.g., Privilege, Item, Experience"
                  data-testid="input-reward-category"
                />
              </div>
              <div className="space-y-2">
                <Label>Quantity Available</Label>
                <Input
                  type="number"
                  min="0"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  placeholder="Number available"
                  data-testid="input-reward-quantity"
                />
              </div>
              <Button
                className="w-full"
                onClick={handleAddReward}
                disabled={!newName || !newPointCost || !newQuantity || addRewardMutation.isPending}
                data-testid="button-submit-add-reward"
              >
                {addRewardMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Add Reward
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
