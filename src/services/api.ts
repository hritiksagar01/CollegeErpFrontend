import axios from "axios";
import { BackendStudent, BackendEmail } from "@/types/backend";

// Replace with your actual Spring Boot backend URL
const API_BASE_URL = "http://localhost:8080/email";

// Sending low attendance students to the backend to send emails
export const sendLowAttendanceEmails = async (
  students: BackendStudent[],
  customSubject?: string,
  customBodyTemplate?: string
) => {
  // Since the backend accepts a single Email object at a time on a POST endpoint
  const emailPromises = students.map((student) => {
    
    // Use custom templates if provided, or fallback to the defaults
    const subject = customSubject || "Low Attendance Alert";
    
    // Replace variables like {{name}} and {{attendance}} in the template if one is provided
    let body = "";
    if (customBodyTemplate) {
      body = customBodyTemplate
        .replace(/\{\{name\}\}/g, student.name)
        .replace(/\{\{attendance\}\}/g, student.attendancePercentage.toString());
    } else {
      body = `Dear ${student.name},\n\nThis is a warning regarding your attendance. Your current attendance is ${student.attendancePercentage}%, which is below the required threshold.\n\nPlease attend classes regularly.\n\nRegards,\nCollege Administration`;
    }

    return axios.post(`${API_BASE_URL}/send-email`, {
       to: student.email,
       subject: subject,
       body: body
    });
  });

  await Promise.all(emailPromises);
  return { message: "All emails sent successfully" };
};

// Sending low attendance students to the backend to generate and download a PDF
// Note: Ensure your Spring Boot backend is updated to accept a POST mapping for this endpoint
export const downloadLowAttendancePdf = async (students: BackendStudent[]) => {
  const response = await axios.post(`${API_BASE_URL}/low-attendance/pdf`, students, {
    responseType: "blob",
  });
  
  // Create a blob link to download
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "low-attendance-report.pdf");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
