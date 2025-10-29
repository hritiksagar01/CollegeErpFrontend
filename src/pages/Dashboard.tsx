import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Calendar, TrendingUp, AlertCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Badge } from "@/components/ui/badge";

interface DashboardStats {
  totalStudents: number;
  averageAttendance: number;
  overallPerformance: string;
  attendanceData: any[];
  performanceDistribution: any[];
  suggestions: string[];
}

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    averageAttendance: 0,
    overallPerformance: "N/A",
    attendanceData: [],
    performanceDistribution: [],
    suggestions: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch students
      const { data: students } = await supabase
        .from("students")
        .select("*")
        .eq("user_id", user.id);

      const totalStudents = students?.length || 0;

      // Fetch attendance data
      const { data: attendanceRecords } = await supabase
        .from("attendance")
        .select("*, students!inner(user_id)")
        .eq("students.user_id", user.id);

      // Calculate average attendance
      let averageAttendance = 0;
      if (students && students.length > 0) {
        const attendanceByStudent = students.map((student) => {
          const studentAttendance = attendanceRecords?.filter(
            (a) => a.student_id === student.id
          ) || [];
          const presentCount = studentAttendance.filter((a) => a.status === "present").length;
          return studentAttendance.length > 0 ? (presentCount / studentAttendance.length) * 100 : 0;
        });
        averageAttendance = attendanceByStudent.reduce((a, b) => a + b, 0) / students.length;
      }

      // Fetch performance data
      const { data: performanceRecords } = await supabase
        .from("performance")
        .select("*, students!inner(user_id)")
        .eq("students.user_id", user.id);

      // Calculate grade distribution
      const gradeCount: { [key: string]: number } = { A: 0, B: 0, C: 0, D: 0, F: 0 };
      performanceRecords?.forEach((record) => {
        gradeCount[record.grade] = (gradeCount[record.grade] || 0) + 1;
      });

      const performanceDistribution = Object.entries(gradeCount).map(([grade, count]) => ({
        name: grade,
        value: count,
      }));

      // Generate AI suggestions
      const suggestions: string[] = [];
      if (averageAttendance < 75) {
        suggestions.push("⚠️ Average attendance is below 75% - Needs improvement");
      }
      const avgGrade = performanceRecords?.reduce((sum, r) => {
        const gradePoints = { A: 4, B: 3, C: 2, D: 1, F: 0 };
        return sum + (gradePoints[r.grade as keyof typeof gradePoints] || 0);
      }, 0) / (performanceRecords?.length || 1);
      
      if (avgGrade < 3) {
        suggestions.push("📚 Consider extra coaching sessions for underperforming students");
      }
      if (suggestions.length === 0) {
        suggestions.push("✅ Overall performance is good! Keep up the great work!");
      }

      // Mock attendance trend data
      const attendanceData = [
        { month: "Jan", attendance: 85 },
        { month: "Feb", attendance: 82 },
        { month: "Mar", attendance: 88 },
        { month: "Apr", attendance: 90 },
        { month: "May", attendance: 87 },
      ];

      setStats({
        totalStudents,
        averageAttendance: Math.round(averageAttendance),
        overallPerformance: avgGrade >= 3 ? "Good" : avgGrade >= 2 ? "Average" : "Needs Improvement",
        attendanceData,
        performanceDistribution,
        suggestions,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ["#4ade80", "#3b82f6", "#fbbf24", "#f97316", "#ef4444"];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Overview of student performance and attendance</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="w-5 h-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalStudents}</div>
            <p className="text-xs text-muted-foreground mt-1">Active students</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-secondary">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Average Attendance</CardTitle>
            <Calendar className="w-5 h-5 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.averageAttendance}%</div>
            <p className="text-xs text-muted-foreground mt-1">Overall attendance rate</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-accent">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Overall Performance</CardTitle>
            <TrendingUp className="w-5 h-5 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.overallPerformance}</div>
            <p className="text-xs text-muted-foreground mt-1">Academic standing</p>
          </CardContent>
        </Card>
      </div>

      {/* AI Suggestions */}
      <Card className="bg-gradient-to-br from-primary/5 to-secondary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-primary" />
            AI-Powered Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {stats.suggestions.map((suggestion, index) => (
            <Badge
              key={index}
              variant={suggestion.includes("⚠️") ? "destructive" : suggestion.includes("📚") ? "secondary" : "default"}
              className="text-sm py-2 px-4 w-full justify-start"
            >
              {suggestion}
            </Badge>
          ))}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Attendance Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.attendanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="attendance" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performance Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.performanceDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {stats.performanceDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;