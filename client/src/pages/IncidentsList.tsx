import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useIncidents } from "@/hooks/use-incidents";
import { format } from "date-fns";
import { Link } from "wouter";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, PlusCircle, Filter } from "lucide-react";
import { incidentTypeEnum } from "@shared/schema";

export default function IncidentsList() {
  const [filterType, setFilterType] = useState<string>("all");
  const [search, setSearch] = useState("");
  const { data: incidents, isLoading } = useIncidents(
    filterType !== "all" ? { type: filterType } : undefined
  );

  // Client-side filtering for search (for MVP simple search)
  const filteredIncidents = incidents?.filter(inc => {
    const fullName = `${inc.student.firstName} ${inc.student.lastName}`.toLowerCase();
    return fullName.includes(search.toLowerCase());
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold">Incidents</h1>
            <p className="text-muted-foreground">Manage and track student behavioral reports.</p>
          </div>
          <Link href="/incidents/new">
            <Button className="shadow-sm">
              <PlusCircle className="mr-2 h-4 w-4" /> New Incident
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-xl border border-border shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by student name..." 
              className="pl-9 bg-background"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-[200px]">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="bg-background">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {incidentTypeEnum.enumValues.map((type) => (
                  <SelectItem key={type} value={type} className="capitalize">
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-[180px]">Date</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Level</TableHead>
                <TableHead className="hidden md:table-cell">Location</TableHead>
                <TableHead className="hidden md:table-cell">Description</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : filteredIncidents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    No incidents found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredIncidents?.map((incident) => (
                  <TableRow key={incident.id} className="group hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium text-xs text-muted-foreground">
                      {incident.occurredAt && format(new Date(incident.occurredAt), "MMM d, yyyy h:mm a")}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {incident.student.lastName}, {incident.student.firstName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="capitalize font-normal border-primary/10 bg-primary/5 text-primary">
                        {incident.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline"
                        data-testid={`badge-level-${incident.id}`}
                        className={`font-normal text-xs ${
                          (incident as any).referralLevel === 'minor' 
                            ? 'border-amber-500/30 text-amber-700 dark:text-amber-400' 
                            : 'border-red-500/30 text-red-700 dark:text-red-400'
                        }`}
                      >
                        {(incident as any).referralLevel === 'minor' ? 'Minor' : 'Major'}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                      {incident.location || "N/A"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell max-w-[250px] truncate text-muted-foreground text-sm">
                      {incident.description}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="h-8">
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}
