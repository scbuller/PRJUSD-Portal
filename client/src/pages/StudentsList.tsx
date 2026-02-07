import { Layout } from "@/components/Layout";
import { useStudents, useCreateStudent } from "@/hooks/use-students";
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
import { Loader2, Search, User, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CALPADS_RACE_CODES } from "@shared/schema";

const RACE_GROUPS = [
  { label: 'American Indian or Alaska Native', codes: [{ code: '100', label: 'American Indian or Alaska Native' }] },
  { label: 'Asian', codes: [
    { code: '201', label: 'Chinese' },
    { code: '202', label: 'Japanese' },
    { code: '203', label: 'Korean' },
    { code: '204', label: 'Vietnamese' },
    { code: '205', label: 'Asian Indian' },
    { code: '206', label: 'Laotian' },
    { code: '207', label: 'Cambodian' },
    { code: '208', label: 'Hmong' },
    { code: '299', label: 'Other Asian' },
  ]},
  { label: 'Pacific Islander', codes: [
    { code: '301', label: 'Native Hawaiian' },
    { code: '302', label: 'Guamanian' },
    { code: '303', label: 'Samoan' },
    { code: '399', label: 'Other Pacific Islander' },
  ]},
  { label: 'Filipino', codes: [{ code: '400', label: 'Filipino' }] },
  { label: 'Black or African American', codes: [{ code: '600', label: 'Black or African American' }] },
  { label: 'White', codes: [{ code: '700', label: 'White' }] },
];

export default function StudentsList({ embedded }: { embedded?: boolean } = {}) {
  const { data: students, isLoading } = useStudents();
  const createStudent = useCreateStudent();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [studentIdInput, setStudentIdInput] = useState("");
  const [grade, setGrade] = useState("");
  const [gender, setGender] = useState("not_specified");
  const [hispanicLatino, setHispanicLatino] = useState(false);
  const [hispanicMissing, setHispanicMissing] = useState(false);
  const [selectedRaceCodes, setSelectedRaceCodes] = useState<string[]>([]);
  const [raceMissing, setRaceMissing] = useState(false);
  const [iepStatus, setIepStatus] = useState(false);
  const [elStatus, setElStatus] = useState(false);
  const [birthDate, setBirthDate] = useState("");
  const [birthCountry, setBirthCountry] = useState("");

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setStudentIdInput("");
    setGrade("");
    setGender("not_specified");
    setHispanicLatino(false);
    setHispanicMissing(false);
    setSelectedRaceCodes([]);
    setRaceMissing(false);
    setIepStatus(false);
    setElStatus(false);
    setBirthDate("");
    setBirthCountry("");
  };

  const toggleRaceCode = (code: string) => {
    setSelectedRaceCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
    if (raceMissing) setRaceMissing(false);
  };

  const handleSubmit = () => {
    if (!firstName || !lastName || !studentIdInput || !grade) {
      toast({ title: "Missing required fields", description: "Please fill in first name, last name, student ID, and grade.", variant: "destructive" });
      return;
    }
    createStudent.mutate({
      firstName,
      lastName,
      studentId: studentIdInput,
      grade: parseInt(grade),
      gender: gender as any,
      ethnicity: 'not_specified' as any,
      hispanicLatino,
      hispanicMissing,
      raceCodes: selectedRaceCodes.length > 0 ? selectedRaceCodes : null,
      raceMissing,
      iepStatus,
      elStatus,
      birthDate: birthDate || null,
      birthCountry: birthCountry || null,
    }, {
      onSuccess: () => {
        toast({ title: "Student added" });
        resetForm();
        setDialogOpen(false);
      },
      onError: () => {
        toast({ title: "Failed to add student", variant: "destructive" });
      }
    });
  };

  const filteredStudents = students?.filter(student =>
    `${student.firstName} ${student.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
    student.studentId.includes(search)
  );

  const Wrapper = embedded ? ({ children }: { children: React.ReactNode }) => <>{children}</> : Layout;

  return (
    <Wrapper>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {!embedded && (
          <div>
            <h1 className="text-2xl font-display font-bold">Student Directory</h1>
            <p className="text-muted-foreground">View and manage student records.</p>
          </div>
          )}
          <Button onClick={() => setDialogOpen(true)} data-testid="button-add-student">
            <Plus className="h-4 w-4 mr-2" />
            Add Student
          </Button>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Student</DialogTitle>
              <DialogDescription>Demographics follow CALPADS data structure standards.</DialogDescription>
            </DialogHeader>
            <div className="space-y-5 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>First Name *</Label>
                  <Input value={firstName} onChange={e => setFirstName(e.target.value)} data-testid="input-first-name" />
                </div>
                <div className="space-y-2">
                  <Label>Last Name *</Label>
                  <Input value={lastName} onChange={e => setLastName(e.target.value)} data-testid="input-last-name" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Student ID *</Label>
                  <Input value={studentIdInput} onChange={e => setStudentIdInput(e.target.value)} data-testid="input-student-id" />
                </div>
                <div className="space-y-2">
                  <Label>Grade *</Label>
                  <Select value={grade} onValueChange={setGrade}>
                    <SelectTrigger data-testid="select-grade"><SelectValue placeholder="Select grade" /></SelectTrigger>
                    <SelectContent>
                      {[...Array(14)].map((_, i) => (
                        <SelectItem key={i} value={String(i)}>{i === 0 ? 'TK/K' : `Grade ${i}`}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Birth Date</Label>
                  <Input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} data-testid="input-birth-date" />
                </div>
                <div className="space-y-2">
                  <Label>Birth Country</Label>
                  <Input value={birthCountry} onChange={e => setBirthCountry(e.target.value)} placeholder="e.g. US" data-testid="input-birth-country" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger data-testid="select-gender"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male (M)</SelectItem>
                    <SelectItem value="female">Female (F)</SelectItem>
                    <SelectItem value="non_binary">Nonbinary (X)</SelectItem>
                    <SelectItem value="not_specified">Not Specified</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="border border-border rounded-md p-4 space-y-4">
                <h3 className="font-display font-semibold text-sm">Ethnicity (CALPADS SINF 2.23)</h3>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="hispanic"
                    checked={hispanicLatino}
                    onCheckedChange={(c) => { setHispanicLatino(c === true); if (c) setHispanicMissing(false); }}
                    disabled={hispanicMissing}
                    data-testid="checkbox-hispanic"
                  />
                  <Label htmlFor="hispanic" className="font-normal">Hispanic or Latino</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="hispanic-missing"
                    checked={hispanicMissing}
                    onCheckedChange={(c) => { setHispanicMissing(c === true); if (c) setHispanicLatino(false); }}
                    data-testid="checkbox-hispanic-missing"
                  />
                  <Label htmlFor="hispanic-missing" className="font-normal text-muted-foreground">Decline to State / Missing</Label>
                </div>
              </div>

              <div className="border border-border rounded-md p-4 space-y-4">
                <h3 className="font-display font-semibold text-sm">Race (CALPADS SINF 2.25-2.29)</h3>
                <p className="text-xs text-muted-foreground">Select one or more. California requires detailed Asian/Pacific Islander subgroups.</p>

                {RACE_GROUPS.map(group => (
                  <div key={group.label} className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{group.label}</p>
                    <div className="grid grid-cols-2 gap-2 pl-2">
                      {group.codes.map(({ code, label }) => (
                        <div key={code} className="flex items-center gap-2">
                          <Checkbox
                            id={`race-${code}`}
                            checked={selectedRaceCodes.includes(code)}
                            onCheckedChange={() => toggleRaceCode(code)}
                            disabled={raceMissing}
                            data-testid={`checkbox-race-${code}`}
                          />
                          <Label htmlFor={`race-${code}`} className="font-normal text-sm">{label}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="flex items-center gap-3 pt-2 border-t border-border">
                  <Checkbox
                    id="race-missing"
                    checked={raceMissing}
                    onCheckedChange={(c) => { setRaceMissing(c === true); if (c) setSelectedRaceCodes([]); }}
                    data-testid="checkbox-race-missing"
                  />
                  <Label htmlFor="race-missing" className="font-normal text-muted-foreground">Decline to State / Missing</Label>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <Checkbox id="iep" checked={iepStatus} onCheckedChange={(c) => setIepStatus(c === true)} data-testid="checkbox-iep" />
                  <Label htmlFor="iep" className="font-normal">IEP Status</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox id="el" checked={elStatus} onCheckedChange={(c) => setElStatus(c === true)} data-testid="checkbox-el" />
                  <Label htmlFor="el" className="font-normal">English Learner</Label>
                </div>
              </div>

              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={createStudent.isPending || !firstName || !lastName || !studentIdInput || !grade}
                data-testid="button-create-student"
              >
                {createStudent.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Add Student
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <div className="bg-card p-4 rounded-md border border-border shadow-sm">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or ID..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search"
            />
          </div>
        </div>

        <div className="bg-card rounded-md border border-border shadow-sm overflow-hidden">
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
              ) : filteredStudents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                    No students found.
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
    </Wrapper>
  );
}
