// src/app/academia/page.tsx
'use client';

import React, { useState } from 'react';
import AdaptiveNavbar from '@/components/navigation/AdaptiveNavbar';
import {
  GraduationCap,
  ShieldCheck,
  Calendar,
  Users,
  Play,
  QrCode,
  CheckCircle2,
  Award,
  MapPin,
} from 'lucide-react';

interface SaturdayWorkshop {
  id: string;
  title: string;
  schedule: string;
  ageGroup: string;
  teacherName: string;
  renasCode: string;
  spotsAvailable: number;
  imageUrl: string;
}

const COBÁN_SATURDAY_WORKSHOPS: SaturdayWorkshop[] = [
  {
    id: 'sat-01',
    title: 'Iniciación al Óleo, Teoría del Color y Proporción',
    schedule: 'Sábados • 09:00 AM a 12:00 PM',
    ageGroup: 'Jóvenes y Adultos (Desde 12 años)',
    teacherName: 'Julio César Cú Alonzo',
    renasCode: 'RENAS-VIGENTE-2026-AV',
    spotsAvailable: 6,
    imageUrl:
      'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'sat-02',
    title: 'Laboratorio Infantil de Dibujo, Acrílico y Creatividad',
    schedule: 'Sábados • 02:30 PM a 05:00 PM',
    ageGroup: 'Niños (6 a 11 años • Entorno Protegido RENAS)',
    teacherName: 'Cuerpo Docente Acreditado ArtiumLabs',
    renasCode: 'RENAS-VERIFICADO-100%',
    spotsAvailable: 5,
    imageUrl:
      'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=80',
  },
];

export default function AcademiaBimodalRenasPage() {
  const [selectedWorkshop, setSelectedWorkshop] = useState<SaturdayWorkshop>(
    COBÁN_SATURDAY_WORKSHOPS[0]
  );
  const [modalityOption, setModalityOption] = useState<'con_materiales_150' | 'sin_materiales_50'>(
    'con_materiales_150'
  );
  const [studentName, setStudentName] = useState<string>('');
  const [parentOrStudentWhatsapp, setParentOrStudentWhatsapp] = useState<string>('');
  const [isEnrolling, setIsEnrolling] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const priceGtq = modalityOption === 'con_materiales_150' ? 150 : 50;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 4500);
  };

  const handleReserveSaturdaySeat = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!studentName.trim() || !parentOrStudentWhatsapp.trim()) {
      showToast('Ingresa el nombre del alumno y un número de WhatsApp.');
      return;
    }

    setIsEnrolling(true);
    try {
      await fetch('/api/webhooks/n8n-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: studentName.trim(),
          whatsapp: parentOrStudentWhatsapp.trim(),
          email: '',
          client_profile: 'familia_academia',
          source_module: 'academia_sabados_coban',
          estimated_value_gtq: priceGtq,
          payload_summary: {
            workshop: selectedWorkshop.title,
            modality:
              modalityOption === 'con_materiales_150'
                ? 'Con Materiales (Q150)'
                : 'Sin Materiales (Q50)',
            renas_verified: selectedWorkshop.renasCode,
          },
        }),
      });
      showToast(
        `¡Cupo reservado para ${studentName}! Te enviamos el pase QR de ingreso por WhatsApp.`
      );
      setStudentName('');
      setParentOrStudentWhatsapp('');
    } catch {
      showToast('Error al reservar cupo.');
    } finally {
      setIsEnrolling(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-[#FAFAFC] relative overflow-hidden noise-overlay">
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0055FF]/20 blur-[150px] orb-float" />
      <div className="pointer-events-none fixed bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#FF5500]/15 blur-[160px]" />

      {toastMessage && (
        <div className="fixed top-24 right-6 z-50 max-w-md gallery-glass rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-[#FFD000]/50">
          <CheckCircle2 className="w-4 h-4 text-[#00FF66] shrink-0" />
          <p className="text-xs font-medium text-white">{toastMessage}</p>
        </div>
      )}

      <AdaptiveNavbar />

      <main className="relative z-10 pt-28 sm:pt-32 pb-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-14">
        {/* Encabezado con Sello Público RENAS Vigente */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#00FF66]/15 border border-[#00FF66]/40">
              <ShieldCheck className="w-4 h-4 text-[#00FF66]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#00FF66]">
                SELLO OFICIAL: 100% DOCENTES CON CERTIFICADO RENAS VIGENTE Y FORMACIÓN PEDAGÓGICA
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
              Academia{' '}
              <span className="font-serif-museum italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#FFD000] via-[#FF5500] to-[#0055FF]">
                Bimodal.
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2 font-mono-tech text-xs text-zinc-300">
            <MapPin className="w-4 h-4 text-[#FF5500]" />
            <span>Sede Presencial: Cobán, Alta Verapaz + Campus Virtual</span>
          </div>
        </div>

        {/* Reserva de Talleres Sabatinos en Cobán (Q150 c/materiales o Q50 s/materiales) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-serif-museum italic text-3xl text-white">
              Talleres Presenciales de Sábado en Cobán
            </h2>

            <div className="grid grid-cols-1 gap-5">
              {COBÁN_SATURDAY_WORKSHOPS.map((ws) => {
                const active = selectedWorkshop.id === ws.id;
                return (
                  <div
                    key={ws.id}
                    onClick={() => setSelectedWorkshop(ws)}
                    className={`cursor-pointer rounded-3xl overflow-hidden border transition-all grid grid-cols-1 sm:grid-cols-12 ${
                      active
                        ? 'gallery-glass border-[#FFD000]'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="sm:col-span-4 h-48 sm:h-auto">
                      <img
                        src={ws.imageUrl}
                        alt={ws.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="sm:col-span-8 p-6 space-y-2.5 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tech text-[10px] text-[#00FF66]">
                            {ws.renasCode}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full font-mono-tech text-[10px] bg-[#FFD000]/20 text-[#FFD000]">
                            {ws.spotsAvailable} cupos disponibles
                          </span>
                        </div>
                        <h3 className="font-serif-museum italic text-2xl text-white">
                          {ws.title}
                        </h3>
                        <p className="text-xs text-zinc-300 flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#0055FF]" />
                          {ws.schedule}
                        </p>
                        <p className="text-xs text-zinc-400 flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-[#FF5500]" />
                          {ws.ageGroup}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Formulario de Inscripción Sabatina */}
          <form
            onSubmit={(e) => void handleReserveSaturdaySeat(e)}
            className="lg:col-span-5 gallery-glass rounded-[32px] p-6 sm:p-8 border-2 border-[#FFD000]/40 space-y-6"
          >
            <div className="border-b border-white/10 pb-4">
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FFD000]">
                INSCRIPCIÓN INMEDIATA • COBÁN
              </span>
              <h3 className="font-serif-museum italic text-3xl text-white mt-1">
                Reservar Cupo de Sábado
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => setModalityOption('con_materiales_150')}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                  modalityOption === 'con_materiales_150'
                    ? 'bg-[#0055FF]/30 border-[#FFD000]'
                    : 'bg-white/[0.03] border-white/10'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-white">
                    Modalidad Completa (Con Todos los Materiales)
                  </p>
                  <p className="text-[11px] text-zinc-300">
                    Incluye lienzo, pigmentos, pinceles, Luminóleo/Artiumflow y caballete.
                  </p>
                </div>
                <span className="font-neo-display text-lg font-bold text-[#FFD000] shrink-0">
                  Q 150
                </span>
              </button>

              <button
                type="button"
                onClick={() => setModalityOption('sin_materiales_50')}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                  modalityOption === 'sin_materiales_50'
                    ? 'bg-[#0055FF]/30 border-[#FFD000]'
                    : 'bg-white/[0.03] border-white/10'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-white">
                    Modalidad Libre (Alumno trae sus materiales)
                  </p>
                  <p className="text-[11px] text-zinc-300">
                    Incluye uso de caballete de estudio y dirección docente completa.
                  </p>
                </div>
                <span className="font-neo-display text-lg font-bold text-[#00FF66] shrink-0">
                  Q 50
                </span>
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Nombre completo del alumno(a) *"
                className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 text-xs text-white"
              />
              <input
                type="tel"
                required
                value={parentOrStudentWhatsapp}
                onChange={(e) => setParentOrStudentWhatsapp(e.target.value)}
                placeholder="WhatsApp del Padre de Familia o Alumno *"
                className="w-full rounded-xl bg-black/70 border border-white/15 px-4 py-3 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={isEnrolling}
              className="artium-cta-flame w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <GraduationCap className="w-4 h-4" />
              <span>
                {isEnrolling
                  ? 'Confirmando Cupo...'
                  : `Reservar Cupo Sabatino (Q ${priceGtq}.00)`}
              </span>
            </button>
          </form>
        </div>

        {/* Cursos Grabados Online con Diploma QR */}
        <section className="space-y-6 pt-6 border-t border-white/10">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-museum italic text-3xl text-white">
              Cursos Digitales a tu Ritmo (Con Diploma QR)
            </h2>
            <span className="font-mono-tech text-xs text-[#00FF66] flex items-center gap-1.5">
              <QrCode className="w-4 h-4" /> Certificación Académica IDAR
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'Química Pictórica: Uso Maestro de Luminóleo y Veladuras',
                lessons: '12 Clases HD',
                price: 'Q 220.00',
              },
              {
                title: 'Ingeniería y Trazado de Muralismo Monumental',
                lessons: '15 Clases HD',
                price: 'Q 280.00',
              },
              {
                title: 'Anatomía Artística y Retrato al Óleo desde Cero',
                lessons: '18 Clases HD',
                price: 'Q 250.00',
              },
            ].map((course) => (
              <div
                key={course.title}
                className="gallery-card-glass rounded-3xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <span className="font-mono-tech text-[10px] text-[#FFD000]">
                    {course.lessons} • DIPLOMA QR VERIFICABLE
                  </span>
                  <h3 className="font-serif-museum italic text-2xl text-white">
                    {course.title}
                  </h3>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="font-neo-display text-lg font-bold text-[#00FF66]">
                    {course.price}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`Curso "${course.title}" pre-cargado para inscripción.`)
                    }
                    className="px-4 py-2 rounded-full text-xs font-bold bg-[#0055FF] text-white flex items-center gap-1.5"
                  >
                    <Play className="w-3 h-3" />
                    <span>Inscribirme</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}