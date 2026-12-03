/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: { '/*': ['./supabase/prod-ca-2021.crt'] },
};

export default nextConfig;
