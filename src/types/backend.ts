export interface BackendStudent {
  id: string | number;
  name: string;
  attendancePercentage: double;
  email: string;
}

export interface BackendEmail {
  id: number;
  subject: string;
  body: string;
  to: string;
}
