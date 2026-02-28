import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://mztaudoevpkvcsqaiocp.supabase.co'; // Replace with your URL
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im16dGF1ZG9ldnBrdmNzcWFpb2NwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0OTk5MjYsImV4cCI6MjA4NjA3NTkyNn0.AJcqyPbXRS7FFbQmbtUenlyRCXBM5tuj__Chsz8qv-I'; // Replace with your anon key

export const supabase = createClient(supabaseUrl, supabaseAnonKey);