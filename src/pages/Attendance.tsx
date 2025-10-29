import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Check, X } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Student {
  id: string;
  name: string;
  roll_number: string;
  department: string;
}

interface AttendanceRecord {
  student_id: string;
  status: "present" | "absent";
}

const Attendance = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Map<string, "present" | "absent">>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));

  useEffect(() => {
    fetchStudentsAndAttendance();
  }, [selectedDate]);

  const fetchStudentsAndAttendance = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: studentsData, error: studentsError } = await supabase
        .from("students")
        .select("id, name, roll_number, department")
        .eq("user_id", user.id)
        .order("name");

      if (studentsError) throw studentsError;

      const { data: attendanceData } = await supabase
        .from("attendance")
        .select("student_id, status")
        .eq("date", selectedDate);

      const attendanceMap = new Map<string, "present" | "absent">();
      attendanceData?.forEach((record) => {
        attendanceMap.set(record.student_id, record.status as "present" | "absent");
      });

      setStudents(studentsData || []);
      setAttendance(attendanceMap);
    } catch (error: any) {
      toast.error(error.message || "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const toggleAttendance = (studentId: string, status: "present" | "absent") => {
    const newAttendance = new Map(attendance);
    if (newAttendance.get(studentId) === status) {
      newAttendance.delete(studentId);
    } else {
      newAttendance.set(studentId, status);
    }
    setAttendance(newAttendance);
  };

  const handleSaveAttendance = async () => {
    setSaving(true);
    try {
      const records: AttendanceRecord[] = [];
      attendance.forEach((status, studentId) => {
        records.push({ student_id: studentId, status });
      });

      // Delete existing attendance for this date
      await supabase
        .from("attendance")
        .delete()
        .eq("date", selectedDate);

      // Insert new attendance records
      if (records.length > 0) {
        const { error } = await supabase
          .from("attendance")
          .insert(
            records.map((r) => ({
              ...r,
              date: selectedDate,
            }))
          );

        if (error) throw error;
      }

      toast.success("Attendance saved successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const calculateStats = () => {
    let present = 0;
    let absent = 0;
    attendance.forEach((status) => {
      if (status === "present") present++;
      else absent++;
    });
    return { present, absent, total: students.length };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading attendance...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Attendance</h1>
        <p className="text-muted-foreground">Mark student attendance</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Select Date
            </CardTitle>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border rounded-md"
              max={format(new Date(), "yyyy-MM-dd")}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{stats.present}</p>
              <p className="text-sm text-muted-foreground">Present</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-destructive">{stats.absent}</p>
              <p className="text-sm text-muted-foreground">Absent</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-sm text-muted-foreground">Total</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {students.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No students found. Add students first.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {students.map((student) => {
              const status = attendance.get(student.id);
              return (
                <Card key={student.id}>
                  <CardContent className="py-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{student.name}</h3>
                        <div className="flex gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            {student.roll_number}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {student.department}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant={status === "present" ? "default" : "outline"}
                          onClick={() => toggleAttendance(student.id, "present")}
                          className="gap-2"
                        >
                          <Check className="w-4 h-4" />
                          Present
                        </Button>
                        <Button
                          variant={status === "absent" ? "destructive" : "outline"}
                          onClick={() => toggleAttendance(student.id, "absent")}
                          className="gap-2"
                        >
                          <X className="w-4 h-4" />
                          Absent
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSaveAttendance}
              disabled={saving || attendance.size === 0}
              size="lg"
            >
              {saving ? "Saving..." : "Save Attendance"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default Attendance;