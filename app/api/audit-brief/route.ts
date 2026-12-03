import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      company,
      focus,
      goal,
      budget,
      timeline,
      brief,
      roiContext,
    } = body;

    if (!name || !company || !email || typeof email !== 'string') {
      return NextResponse.json(
        {
          error:
            'Please provide your full name, a valid work email, and company name.',
        },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json(
        { error: 'Please enter a valid work email address.' },
        { status: 400 }
      );
    }

    const refSuffix = Math.floor(1000 + Math.random() * 9000);
    const referenceId = `GZQ-2026-${refSuffix}`;

    return NextResponse.json({
      referenceId,
      submittedAt: new Date().toISOString(),
      assignedArchitect: 'Principal Systems Architect (Staff L7)',
      brief: {
        name: String(name).trim(),
        email: String(email).trim(),
        company: String(company).trim(),
        focus: focus || 'Custom SaaS / MVP',
        goal: goal || 'Reduce Operational Costs',
        budget: budget || '$35k – $75k',
        timeline: timeline || 'Immediate (Within 2 Weeks)',
        notes: brief ? String(brief).trim() : '',
        roiContext: roiContext || 'To be modeled in Audit Call',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to process architecture audit brief.' },
      { status: 500 }
    );
  }
}
