import { Layout } from "@/components/Layout";
import { useStudents } from "@/hooks/use-students";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Search, User } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function StudentsList() {
  const { data: students, isLoading } = useStudents();
  const [search, setSearch] = useState("");

  const filteredStudents = students?.filter(student => 
    `${student.firstName} ${student.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
    student.studentId.includes(search)
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-display font-bold">Student Directory</h1>
            <p className="text-muted-foreground">View and manage student records.</p>
          </div>
          <Button>Add Student</Button>
        </div>

        <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
           <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or ID..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Student ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : filteredStudents?.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-mono text-xs">{student.studentId}</TableCell>
                  <TableCell className="font-medium flex items-center gap-2">
                    <div className="bg-secondary p-1.5 rounded-full">
                      <User className="h-4 w-4 text-muted-foreground" />
                    </div>
                    {student.lastName}, {student.firstName}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">Grade {student.grade}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/students/${student.id}`}>
                      <Button variant="ghost" size="sm" data-testid={`button-history-${student.id}`}>History</Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}
