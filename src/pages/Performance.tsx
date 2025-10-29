import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
  DialogTrigger,
} from "@/components/ui/dialog";

interface Student {
  id: string;
  name: string;
  roll_number: string;
}

interface PerformanceRecord {
  id: string;
  student_id: string;
  subject: string;
  marks: number;
  grade: string;
  semester: string;
  students: {
    name: string;
    roll_number: string;
  };
}

const Performance = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [performances, setPerformances] = useState<PerformanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    student_id: "",
    subject: "",
    marks: "",
    semester: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [studentsRes, performancesRes] = await Promise.all([
        supabase
          .from("students")
          .select("id, name, roll_number")
          .eq("user_id", user.id)
          .order("name"),
        supabase
          .from("performance")
          .select(`
            id,
            student_id,
            subject,
            marks,
            grade,
            semester,
            students!inner (
              name,
              roll_number,
              user_id
            )
          `)
          .eq("students.user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (studentsRes.error) throw studentsRes.error;
      if (performancesRes.error) throw performancesRes.error;

      setStudents(studentsRes.data || []);
      setPerformances(performancesRes.data || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const calculateGrade = (marks: number): string => {
    if (marks >= 90) return "A";
    if (marks >= 80) return "B";
    if (marks >= 70) return "C";
    if (marks >= 60) return "D";
    return "F";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const marks = parseFloat(formData.marks);
      const grade = calculateGrade(marks);

      const { error } = await supabase.from("performance").insert([
        {
          student_id: formData.student_id,
          subject: formData.subject,
          marks,
          grade,
          semester: formData.semester,
        },
      ]);

      if (error) throw error;

      toast.success("Performance record added successfully");
      setOpen(false);
      setFormData({ student_id: "", subject: "", marks: "", semester: "" });
      fetchData();
    } catch (error: any) {
      toast.error(error.message || "Failed to add performance record");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("performance").delete().eq("id", id);
      if (error) throw error;

      toast.success("Performance record deleted");
      fetchData();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete record");
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case "A": return "default";
      case "B": return "secondary";
      case "C": return "secondary";
      case "D": return "outline";
      case "F": return "destructive";
      default: return "secondary";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading performance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-4xl font-bold mb-2">Performance</h1>
          <p className="text-muted-foreground">Track student academic performance</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Performance
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Performance Record</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="student">Student *</Label>
                <Select
                  value={formData.student_id}
                  onValueChange={(value) =>
                    setFormData({ ...formData, student_id: value })
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select student" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((student) => (
                      <SelectItem key={student.id} value={student.id}>
                        {student.name} ({student.roll_number})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject">Subject *</Label>
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  placeholder="Mathematics"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="marks">Marks (0-100) *</Label>
                <Input
                  id="marks"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.marks}
                  onChange={(e) =>
                    setFormData({ ...formData, marks: e.target.value })
                  }
                  placeholder="85"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="semester">Semester *</Label>
                <Input
                  id="semester"
                  value={formData.semester}
                  onChange={(e) =>
                    setFormData({ ...formData, semester: e.target.value })
                  }
                  placeholder="Fall 2024"
                  required
                />
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={saving} className="flex-1">
                  {saving ? "Saving..." : "Add Record"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {performances.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No performance records found. Add your first record!
            </p>
            <Button onClick={() => setOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Performance Record
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {performances.map((record) => (
            <Card key={record.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">{record.students.name}</CardTitle>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="secondary">{record.students.roll_number}</Badge>
                      <Badge variant="outline">{record.semester}</Badge>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(record.id)}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Subject</p>
                    <p className="font-semibold">{record.subject}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Marks</p>
                    <p className="font-semibold text-2xl">{record.marks}/100</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Grade</p>
                    <Badge variant={getGradeColor(record.grade)} className="text-lg px-4 py-1">
                      {record.grade}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Performance;