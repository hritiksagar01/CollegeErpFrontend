import axios from "axios";
import { BackendStudent } from "@/types/backend";

// Replace with your actual Spring Boot backend URL
const API_BASE_URL = "http://localhost:8080/email";

// Sending low attendance students to the backend to send emails
export const sendLowAttendanceEmails = async (students: BackendStudent[]) => {
  const response = await axios.post(`${API_BASE_URL}/send-low-attendance`, students);
  return response.data;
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
