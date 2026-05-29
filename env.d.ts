/// <reference types="vite/client" />

declare namespace NodeJS {
  interface ProcessEnv {
    SPOONACULAR_API_KEY: string;
    GEMINI_API_KEY: string;
    API_KEY: string;
    
    // Supabase
    EXPO_PUBLIC_SUPABASE_URL: string;
    EXPO_PUBLIC_SUPABASE_ANON_KEY: string;
  }
}
