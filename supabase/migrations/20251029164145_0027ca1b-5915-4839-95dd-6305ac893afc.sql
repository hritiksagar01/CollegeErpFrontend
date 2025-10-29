-- Create students table
CREATE TABLE public.students (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  roll_number TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  year INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create attendance table
CREATE TABLE public.attendance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id, date)
);

-- Create performance table
CREATE TABLE public.performance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  marks DECIMAL NOT NULL CHECK (marks >= 0 AND marks <= 100),
  grade TEXT NOT NULL,
  semester TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance ENABLE ROW LEVEL SECURITY;

-- RLS Policies for students table
CREATE POLICY "Users can view all students"
  ON public.students FOR SELECT
  USING (true);

CREATE POLICY "Users can create students"
  ON public.students FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their students"
  ON public.students FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their students"
  ON public.students FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for attendance table
CREATE POLICY "Users can view all attendance"
  ON public.attendance FOR SELECT
  USING (true);

CREATE POLICY "Users can create attendance"
  ON public.attendance FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.students 
    WHERE id = student_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can update attendance"
  ON public.attendance FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.students 
    WHERE id = student_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can delete attendance"
  ON public.attendance FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.students 
    WHERE id = student_id AND user_id = auth.uid()
  ));

-- RLS Policies for performance table
CREATE POLICY "Users can view all performance"
  ON public.performance FOR SELECT
  USING (true);

CREATE POLICY "Users can create performance"
  ON public.performance FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.students 
    WHERE id = student_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can update performance"
  ON public.performance FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.students 
    WHERE id = student_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can delete performance"
  ON public.performance FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.students 
    WHERE id = student_id AND user_id = auth.uid()
  ));

-- Create function to calculate grade based on marks
CREATE OR REPLACE FUNCTION public.calculate_grade(marks DECIMAL)
RETURNS TEXT AS $$
BEGIN
  IF marks >= 90 THEN RETURN 'A';
  ELSIF marks >= 80 THEN RETURN 'B';
  ELSIF marks >= 70 THEN RETURN 'C';
  ELSIF marks >= 60 THEN RETURN 'D';
  ELSE RETURN 'F';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_performance_updated_at
  BEFORE UPDATE ON public.performance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_students_roll_number ON public.students(roll_number);
CREATE INDEX idx_students_department ON public.students(department);
CREATE INDEX idx_students_user_id ON public.students(user_id);
CREATE INDEX idx_attendance_student_id ON public.attendance(student_id);
CREATE INDEX idx_attendance_date ON public.attendance(date);
CREATE INDEX idx_performance_student_id ON public.performance(student_id);