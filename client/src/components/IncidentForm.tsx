import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertIncidentSchema, incidentTypeEnum, incidentLocationEnum, incidentMotivationEnum, adminActionEnum, referralLevelEnum } from "@shared/schema";
import { useStudents } from "@/hooks/use-students";
import { useCreateIncident } from "@/hooks/use-incidents";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { Separator } from "@/components/ui/separator";

const formSchema = insertIncidentSchema.extend({
  studentId: z.coerce.number({ required_error: "Student is required" }),
  occurredAt: z.coerce.date().optional(),
  referralLevel: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  motivation: z.string().optional().nullable(),
  adminAction: z.string().optional().nullable(),
  othersInvolved: z.string().optional().nullable(),
  timeOfDay: z.string().optional().nullable(),
  preReferralActions: z.string().optional().nullable(),
});

const PRE_REFERRAL_OPTIONS = [
  "Verbal warning / redirect",
  "Proximity / seating change",
  "Student conference",
  "Parent/guardian contact",
  "Loss of privilege",
  "Buddy room / cool-down",
  "Behavior reflection sheet",
  "Restorative conversation",
];

const TIME_OF_DAY_OPTIONS = [
  { value: "before_school", label: "Before School" },
  { value: "morning", label: "Morning (Period 1-2)" },
  { value: "mid_morning", label: "Mid-Morning (Period 3-4)" },
  { value: "lunch", label: "Lunch / Nutrition" },
  { value: "afternoon", label: "Afternoon (Period 5-6)" },
  { value: "after_school", label: "After School" },
];

function formatEnumLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export function IncidentForm() {
  const { data: students, isLoading: loadingStudents } = useStudents();
  const createIncident = useCreateIncident();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "behavioral",
      referralLevel: "major",
      description: "",
      location: undefined,
      motivation: undefined,
      adminAction: undefined,
      othersInvolved: "",
      timeOfDay: undefined,
      preReferralActions: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await createIncident.mutateAsync(values as any);
      toast({
        title: "Incident Reported",
        description: "The incident has been successfully recorded.",
      });
      setLocation("/incidents");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to report incident. Please try again.",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-bold font-display">Office Discipline Referral</h2>
        <p className="text-sm text-muted-foreground">Complete the referral form using the SWIS-standard fields below.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Who</h3>
            <Separator />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="studentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value?.toString()}
                    disabled={loadingStudents}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-student">
                        <SelectValue placeholder={loadingStudents ? "Loading..." : "Select student"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {students?.map((student) => (
                        <SelectItem key={student.id} value={student.id.toString()}>
                          {student.lastName}, {student.firstName} (ID: {student.studentId})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="othersInvolved"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Others Involved</FormLabel>
                  <FormControl>
                    <Input 
                      data-testid="input-others-involved"
                      placeholder="Names of other students involved" 
                      {...field} 
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">What</h3>
            <Separator />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Problem Behavior</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {incidentTypeEnum.enumValues.map((type) => (
                        <SelectItem key={type} value={type}>
                          {formatEnumLabel(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="referralLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Referral Level</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || "major"}>
                    <FormControl>
                      <SelectTrigger data-testid="select-referral-level">
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="minor">Minor (Classroom-Managed)</SelectItem>
                      <SelectItem value="major">Major (Office-Managed)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="motivation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Possible Motivation</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                    <FormControl>
                      <SelectTrigger data-testid="select-motivation">
                        <SelectValue placeholder="Select motivation" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {incidentMotivationEnum.enumValues.map((m) => (
                        <SelectItem key={m} value={m}>
                          {formatEnumLabel(m)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">When & Where</h3>
            <Separator />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormField
              control={form.control}
              name="occurredAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date & Time</FormLabel>
                  <FormControl>
                    <Input 
                      data-testid="input-occurred-at"
                      type="datetime-local" 
                      {...field} 
                      value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ""}
                      onChange={(e) => field.onChange(new Date(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="timeOfDay"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time of Day</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                    <FormControl>
                      <SelectTrigger data-testid="select-time-of-day">
                        <SelectValue placeholder="Select period" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {TIME_OF_DAY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                    <FormControl>
                      <SelectTrigger data-testid="select-location">
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {incidentLocationEnum.enumValues.map((loc) => (
                        <SelectItem key={loc} value={loc}>
                          {formatEnumLabel(loc)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Details</h3>
            <Separator />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea 
                    data-testid="input-description"
                    placeholder="Describe the incident in detail..." 
                    className="min-h-[120px] resize-y"
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Pre-Referral Actions</h3>
            <Separator />
            <p className="text-xs text-muted-foreground">Document classroom interventions attempted before this referral.</p>
          </div>

          <FormField
            control={form.control}
            name="preReferralActions"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Interventions Tried</FormLabel>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {PRE_REFERRAL_OPTIONS.map((option) => {
                    const selected = (field.value || "").split(", ").filter(Boolean);
                    const isSelected = selected.includes(option);
                    return (
                      <label
                        key={option}
                        data-testid={`checkbox-prereferral-${option.toLowerCase().replace(/[\s\/]+/g, '-')}`}
                        className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm cursor-pointer transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/10 text-foreground"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={isSelected}
                          onChange={() => {
                            const newSelected = isSelected
                              ? selected.filter((s) => s !== option)
                              : [...selected, option];
                            field.onChange(newSelected.join(", "));
                          }}
                        />
                        <div className={`h-4 w-4 rounded border flex items-center justify-center ${isSelected ? "bg-primary border-primary" : "border-muted-foreground/40"}`}>
                          {isSelected && <span className="text-primary-foreground text-xs">&#10003;</span>}
                        </div>
                        <span className="leading-tight">{option}</span>
                      </label>
                    );
                  })}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Administrative Decision</h3>
            <Separator />
          </div>

          <FormField
            control={form.control}
            name="adminAction"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Action Taken</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                  <FormControl>
                    <SelectTrigger data-testid="select-admin-action">
                      <SelectValue placeholder="Select action taken" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {adminActionEnum.enumValues.map((action) => (
                      <SelectItem key={action} value={action}>
                        {formatEnumLabel(action)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end gap-4 pt-4 border-t">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setLocation("/")}
              disabled={createIncident.isPending}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createIncident.isPending}
              data-testid="button-submit"
            >
              {createIncident.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
                </>
              ) : (
                "Submit Referral"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
