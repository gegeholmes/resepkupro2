import { createClient } from '@supabase/supabase-js';

// Menggunakan kredensial dari proyek resepkupro.com Anda
const supabaseUrl = 'https://ivpfxugozwctxvqkiuog.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml2cGZ4dWdvendjdHh2cWtpdW9nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg3NDE4MjMsImV4cCI6MjA4NDMxNzgyM30.2wd1CuKvrQ6hPofj_YwqOEVI_1b0lWGGLuqFvhZMyBQ';

export const supabase = createClient(supabaseUrl, supabaseKey);