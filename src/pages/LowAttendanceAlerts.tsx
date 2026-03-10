import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, FileText, AlertTriangle, RefreshCw, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { sendLowAttendanceEmails, downloadLowAttendancePdf } from "@/services/api";
import { BackendStudent } from "@/types/backend";
import { supabase } from "@/integrations/supabase/client";

const LowAttendanceAlerts = () =>
 {
  const [students, setStudents] = useState<BackendStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingEmails, setSendingEmails] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  
  // Email Customization State
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [customSubject, setCustomSubject] = useState("Low Attendance Alert");
  const [customBody, setCustomBody] = useState("Dear {{name}},\n\nThis is a warning regarding your attendance. Your current attendance is {{attendance}}%, which is below the required threshold.\n\nPlease attend classes regularly.\n\nRegards,\nCollege Administration");

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("User not authenticated.");
        return;
      }

      // Fetch students for the current user
      const { data: studentsData, error: studentsError } = await supabase
        .from("students")
        .select("*")
        .eq("user_id", user.id);

      if (studentsError) throw studentsError;

      // Fetch attendance records for these students
      const { data: attendanceData, error: attendanceError } = await supabase
        .from("attendance")
        .select("*")
        .in("student_id", studentsData.map(s => s.id));

      if (attendanceError) throw attendanceError;

      // Calculate attendance percentages
      const calculatedStudents: BackendStudent[] = [];

      for (const student of studentsData) {
        const studentAttendance = attendanceData.filter(a => a.student_id === student.id);
        const totalClasses = studentAttendance.length;

        if (totalClasses > 0) {
          const presentClasses = studentAttendance.filter(a => a.status === 'present').length;
          const percentage = Math.round((presentClasses / totalClasses) * 100);

          // Threshold for low attendance (e.g., < 75%)
          if (percentage < 75) {
            calculatedStudents.push({
              id: student.id,
              name: student.name,
              email: student.email,
              attendancePercentage: percentage
            });
          }
        }
      }

      setStudents(calculatedStudents);

    } catch (error) {
      console.error(error);
      toast.error("Failed to fetch data from Supabase.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleSendEmails = async () => {
    if (students.length === 0) return toast.info("No students to email.");
    setSendingEmails(true);
    setIsEmailModalOpen(false);
    try {
      await sendLowAttendanceEmails(students, customSubject, customBody);
      toast.success("Emails sent successfully to students with low attendance!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to send emails.");
    } finally {
      setSendingEmails(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (students.length === 0) return toast.info("No students to generate report for.");
    setDownloadingPdf(true);
    try {
      await downloadLowAttendancePdf(students);
      toast.success("PDF report downloaded.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to download PDF report.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Low Attendance Alerts
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage alerts for students falling below attendance criteria.
          </p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" onClick={fetchStudents} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Dialog open={isEmailModalOpen} onOpenChange={setIsEmailModalOpen}>
            <DialogTrigger asChild>
              <Button disabled={sendingEmails}>
                <Mail className="w-4 h-4 mr-2" />
                {sendingEmails ? "Sending..." : "Setup Emails"}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Customize Alert Email</DialogTitle>
                <DialogDescription>
                  Review or edit the email that will be sent to {students.length} students. Use {"{{name}}"} and {"{{attendance}}"} as dynamic variables.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="body">Email Body (Template)</Label>
                  <Textarea
                    id="body"
                    className="min-h-[150px]"
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsEmailModalOpen(false)}>Cancel</Button>
                <Button onClick={handleSendEmails} disabled={sendingEmails || students.length === 0}>
                  <Mail className="w-4 h-4 mr-2" />
                  Send to {students.length} Students
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button variant="secondary" onClick={handleDownloadPdf} disabled={downloadingPdf}>
            <FileText className="w-4 h-4 mr-2" />
            {downloadingPdf ? "Generating..." : "Download Report"}
          </Button>
        </div>
      </div>

       <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Students at Risk ({students.length})
            </CardTitle>
            <CardDescription>
              Students currently identified by the system as having low attendance.
            </CardDescription>
          </CardHeader>
          <CardContent>
             {loading ? (
                 <div className="flex justify-center p-8">
                     <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                 </div>
             ) : students.length === 0 ? (
                  <div className="text-center p-8 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
                      No students currently flagged for low attendance.
                  </div>
             ) : (
                <div className="rounded-md border">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-muted text-muted-foreground">
                        <tr>
                            <th className="p-4 font-medium">Name</th>
                            <th className="p-4 font-medium">Email</th>
                            <th className="p-4 font-medium text-right">Attendance %</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y">
                        {students.map((student) => (
                            <tr key={student.id} className="hover:bg-muted/50 transition-colors">
                                <td className="p-4 font-medium">{student.name}</td>
                                <td className="p-4 text-muted-foreground">{student.email}</td>
                                <td className="p-4 text-right">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-destructive/10 text-destructive">
                                        {student.attendancePercentage}%
                                    </span>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
             )}
          </CardContent>
       </Card>
    </div>
  );
};

export default LowAttendanceAlerts;
