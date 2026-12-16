// src/app/api/checkout/recurrente/route.ts
import { NextResponse } from 'next/server';

const DISABLED_RESPONSE = {
  error: 'Endpoint deshabilitado por migración de seguridad v3.1',
} as const;

function respondGone() {
  return NextResponse.json(DISABLED_RESPONSE, { status: 410 });
}

export async function GET() {
  return respondGone();
}

export async function POST() {
  return respondGone();
}

export async function PUT() {
  return respondGone();
}

export async function PATCH() {
  return respondGone();
}

export async function DELETE() {
  return respondGone();
}