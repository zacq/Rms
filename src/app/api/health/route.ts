import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    service: 'KodiSalama White-Label Rental Platform',
    status: 'healthy',
    deploymentTarget: 'netlify-serverless',
    timestamp: new Date().toISOString(),
  });
}
