-- Create shift_types table
CREATE TABLE IF NOT EXISTS public.shift_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL,
    start_time TIME,
    end_time TIME,
    duration_hours NUMERIC(4, 2) NOT NULL DEFAULT 0,
    color_bg VARCHAR(20) NOT NULL,
    color_text VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create staff table
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    employee_code VARCHAR(20) UNIQUE,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    nickname VARCHAR(20),
    role VARCHAR(50) NOT NULL,
    position_title VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create rosters table
CREATE TABLE IF NOT EXISTS public.rosters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    shift_id UUID NOT NULL REFERENCES public.shift_types(id),
    shift_date DATE NOT NULL,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(staff_id, shift_date)
);

-- Create leave_requests table
CREATE TABLE IF NOT EXISTS public.leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    leave_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create profiles table (optional, extending user info if needed beyond staff)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(100),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create activity_logs table
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insert Default Shift Types
INSERT INTO public.shift_types (code, name, start_time, end_time, duration_hours, color_bg, color_text)
VALUES
    ('M', 'เวรเช้า', '08:00:00', '16:00:00', 8.0, 'bg-teal-100', 'text-teal-800'),
    ('E', 'เวรบ่าย', '16:00:00', '00:00:00', 8.0, 'bg-blue-100', 'text-blue-800'),
    ('N', 'เวรดึก', '00:00:00', '08:00:00', 8.0, 'bg-indigo-100', 'text-indigo-800'),
    ('OFF', 'วันหยุด', NULL, NULL, 0, 'bg-gray-100', 'text-gray-800'),
    ('L', 'วันลา', NULL, NULL, 0, 'bg-rose-100', 'text-rose-800')
ON CONFLICT (code) DO NOTHING;

-- RLS setup (Development mode: open for authenticated users)
ALTER TABLE public.shift_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read shift_types" ON public.shift_types FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated all shift_types" ON public.shift_types FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read staff" ON public.staff FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated all staff" ON public.staff FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read rosters" ON public.rosters FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated all rosters" ON public.rosters FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read leave_requests" ON public.leave_requests FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated all leave_requests" ON public.leave_requests FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated all profiles" ON public.profiles FOR ALL TO authenticated USING (id = auth.uid());

CREATE POLICY "Allow authenticated insert activity_logs" ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow authenticated read activity_logs" ON public.activity_logs FOR SELECT TO authenticated USING (true);
