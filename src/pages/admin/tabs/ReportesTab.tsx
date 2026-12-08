import React, { useMemo, useState } from 'react';
import {
  User,
  FileText,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  Timer,
  Star,
  Building2,
  Wrench,
  MapPin,
  Users,
  BarChart3,
  Filter,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { OrdenDetalleAdmin } from '../../../types';

interface ReportesTabProps {
  ordenes: OrdenDetalleAdmin[];
  onOpenPerfil?: () => void;
}

type PeriodoFiltro = 'hoy' | '7d' | 'mes' | 'todo' | 'custom';

/* ─────────────── Utilidades de fecha seguras para iOS Safari ─────────────── */

function parseFechaSegura(valor?: string | null): Date | null {
  if (!valor) return null;
  const trimmed = String(valor).trim();
  if (!trimmed) return null;

  // Si es solo YYYY-MM-DD, construir en hora local (evita desfase UTC en GMT-5)
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (soloFecha) {
    const d = new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]), 12, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Reemplazar espacio entre fecha y hora por 'T' para compatibilidad con iOS Safari
  const normalizada = trimmed.includes(' ') && !trimmed.includes('T')
    ? trimmed.replace(' ', 'T')
    : trimmed;

  const d = new Date(normalizada);
  return Number.isNaN(d.getTime()) ? null : d;
}

function inicioDiaLocal(fechaStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaStr);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
}

function finDiaLocal(fechaStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaStr);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999);
}

function formatFechaCorta(fecha: Date | null): string {
  if (!fecha) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(fecha);
  } catch {
    return fecha.toLocaleDateString('es-PE');
  }
}

function formatDiaClave(fecha: Date): { key: string; label: string } {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return {
    key: `${y}-${m}-${d}`,
    label: `${d} ${meses[fecha.getMonth()]}`,
  };
}

function obtenerFechaReferencia(o: OrdenDetalleAdmin): Date | null {
  return (
    parseFechaSegura(o.fechaPactada) ||
    parseFechaSegura(o.fechaCreacion) ||
    parseFechaSegura(o.fechaAsignacion) ||
    parseFechaSegura(o.fechaProgramada)
  );
}

function obtenerCuentaNombre(o: OrdenDetalleAdmin): string {
  const raw = o.cuenta?.nombre || o.cuentaNombre || '';
  const limpio = raw.trim();
  if (!limpio || limpio.toUpperCase().startsWith('CTA-')) return 'Particular';
  return limpio;
}

function obtenerTecnicoNombre(o: OrdenDetalleAdmin): string {
  return (o.tecnicoNombre || o.nombreTecnico || o.tecnico?.nombre || '').trim() || 'Sin asignar';
}

function obtenerDistrito(o: OrdenDetalleAdmin): string {
  return (o.distrito || o.afiliadoDistrito || o.distritoAfiliado || o.cliente?.distrito || '').trim() || 'Sin distrito';
}

function calcularDuracionMin(o: OrdenDetalleAdmin): number | null {
  const llegada = parseFechaSegura(o.fechaLlegada);
  const fin = parseFechaSegura(o.fechaFinalizacion);
  if (!llegada || !fin) return null;
  const diffMin = Math.round((fin.getTime() - llegada.getTime()) / 60000);
  if (diffMin < 0 || diffMin > 1440) return null;
  return diffMin;
}

function formatearDuracion(minutos: number | null): string {
  if (minutos === null || Number.isNaN(minutos)) return '—';
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function obtenerCalificacion(o: OrdenDetalleAdmin): number | null {
  const raw = o.hojaServicio?.calificacion ?? o.hojaServicio?.calificacionAfiliado;
  if (typeof raw !== 'number' || Number.isNaN(raw) || raw < 1 || raw > 5) return null;
  return raw;
}

/* ─────────────── Componente principal ─────────────── */

export const ReportesTab: React.FC<ReportesTabProps> = ({ ordenes, onOpenPerfil }) => {
  const [periodo, setPeriodo] = useState<PeriodoFiltro>('todo');
  const [fechaDesde, setFechaDesde] = useState<string>('');
  const [fechaHasta, setFechaHasta] = useState<string>('');
  const [filtroCuenta, setFiltroCuenta] = useState<string>('ALL');
  const [filtroEspecialidad, setFiltroEspecialidad] = useState<string>('ALL');
  const [filtroTecnico, setFiltroTecnico] = useState<string>('ALL');
  const [exportandoPdf, setExportandoPdf] = useState<boolean>(false);
  const [ahoraRef] = useState<number>(() => Date.now());

  const listadoBase = useMemo(() => (ordenes || []).filter(Boolean), [ordenes]);

  // Opciones dinámicas de filtros desde las órdenes cargadas
  const opcionesFiltros = useMemo(() => {
    const cuentasSet = new Set<string>();
    const espSet = new Set<string>();
    const tecSet = new Set<string>();

    for (const o of listadoBase) {
      cuentasSet.add(obtenerCuentaNombre(o));
      if (o.tipoServicio?.trim()) espSet.add(o.tipoServicio.trim());
      const tec = obtenerTecnicoNombre(o);
      if (tec !== 'Sin asignar') tecSet.add(tec);
    }

    return {
      cuentas: Array.from(cuentasSet).sort((a, b) => a.localeCompare(b, 'es')),
      especialidades: Array.from(espSet).sort((a, b) => a.localeCompare(b, 'es')),
      tecnicos: Array.from(tecSet).sort((a, b) => a.localeCompare(b, 'es')),
    };
  }, [listadoBase]);

  // Filtrado de órdenes
  const ordenesFiltradas = useMemo(() => {
    const hoy = new Date(ahoraRef);
    const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
    const inicio7d = new Date(inicioHoy.getTime() - 6 * 86400000);
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1, 0, 0, 0, 0);

    const customIni = periodo === 'custom' && fechaDesde ? inicioDiaLocal(fechaDesde) : null;
    const customFin = periodo === 'custom' && fechaHasta ? finDiaLocal(fechaHasta) : null;

    return listadoBase.filter((o) => {
      if (filtroCuenta !== 'ALL' && obtenerCuentaNombre(o) !== filtroCuenta) return false;
      if (filtroEspecialidad !== 'ALL' && (o.tipoServicio || '').trim() !== filtroEspecialidad) return false;
      if (filtroTecnico !== 'ALL' && obtenerTecnicoNombre(o) !== filtroTecnico) return false;

      if (periodo !== 'todo') {
        const ref = obtenerFechaReferencia(o);
        if (!ref) return false;
        if (periodo === 'hoy' && ref < inicioHoy) return false;
        if (periodo === '7d' && ref < inicio7d) return false;
        if (periodo === 'mes' && ref < inicioMes) return false;
        if (periodo === 'custom') {
          if (customIni && ref < customIni) return false;
          if (customFin && ref > customFin) return false;
        }
      }

      return true;
    });
  }, [listadoBase, periodo, fechaDesde, fechaHasta, filtroCuenta, filtroEspecialidad, filtroTecnico, ahoraRef]);

  // Cálculo de métricas y desgloses
  const metricas = useMemo(() => {
    const total = ordenesFiltradas.length;
    let finalizadas = 0;
    let enProceso = 0;
    let pendientes = 0;
    let canceladas = 0;

    const tiempos: number[] = [];
    const calificaciones: number[] = [];
    const distribucionEstrellas: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    const porDiaMap = new Map<string, { label: string; count: number }>();
    const porCuentaMap = new Map<string, { total: number; finalizadas: number }>();
    const porEspMap = new Map<string, { total: number; finalizadas: number }>();
    const porDistritoMap = new Map<string, { total: number; finalizadas: number }>();
    const porTecnicoMap = new Map<
      string,
      { total: number; finalizadas: number; canceladas: number; tiempos: number[]; ratings: number[] }
    >();

    for (const o of ordenesFiltradas) {
      const estado = String(o.estado || '');
      if (estado === 'FINALIZADA') finalizadas += 1;
      else if (estado === 'EN_DOMICILIO' || estado === 'EN_CAMINO') enProceso += 1;
      else if (estado === 'PENDIENTE') pendientes += 1;
      else if (estado === 'CANCELADA') canceladas += 1;

      const dur = calcularDuracionMin(o);
      if (dur !== null) tiempos.push(dur);

      const cal = obtenerCalificacion(o);
      if (cal !== null) {
        calificaciones.push(cal);
        const redondeado = Math.min(5, Math.max(1, Math.round(cal)));
        distribucionEstrellas[redondeado] += 1;
      }

      const ref = obtenerFechaReferencia(o);
      if (ref) {
        const { key, label } = formatDiaClave(ref);
        const prev = porDiaMap.get(key);
        porDiaMap.set(key, { label, count: (prev?.count || 0) + 1 });
      }

      const cta = obtenerCuentaNombre(o);
      const prevCta = porCuentaMap.get(cta) || { total: 0, finalizadas: 0 };
      prevCta.total += 1;
      if (estado === 'FINALIZADA') prevCta.finalizadas += 1;
      porCuentaMap.set(cta, prevCta);

      const esp = (o.tipoServicio || '').trim() || 'General';
      const prevEsp = porEspMap.get(esp) || { total: 0, finalizadas: 0 };
      prevEsp.total += 1;
      if (estado === 'FINALIZADA') prevEsp.finalizadas += 1;
      porEspMap.set(esp, prevEsp);

      const dist = obtenerDistrito(o);
      const prevDist = porDistritoMap.get(dist) || { total: 0, finalizadas: 0 };
      prevDist.total += 1;
      if (estado === 'FINALIZADA') prevDist.finalizadas += 1;
      porDistritoMap.set(dist, prevDist);

      const tec = obtenerTecnicoNombre(o);
      if (tec !== 'Sin asignar') {
        const prevTec = porTecnicoMap.get(tec) || {
          total: 0,
          finalizadas: 0,
          canceladas: 0,
          tiempos: [],
          ratings: [],
        };
        prevTec.total += 1;
        if (estado === 'FINALIZADA') prevTec.finalizadas += 1;
        if (estado === 'CANCELADA') prevTec.canceladas += 1;
        if (dur !== null) prevTec.tiempos.push(dur);
        if (cal !== null) prevTec.ratings.push(cal);
        porTecnicoMap.set(tec, prevTec);
      }
    }

    const tasaCierre = total > 0 ? Math.round((finalizadas / total) * 100) : 0;
    const pctCanceladas = total > 0 ? Math.round((canceladas / total) * 100) : 0;
    const tiempoPromedioMin =
      tiempos.length > 0 ? Math.round(tiempos.reduce((acc, v) => acc + v, 0) / tiempos.length) : null;
    const ratingPromedio =
      calificaciones.length > 0
        ? calificaciones.reduce((acc, v) => acc + v, 0) / calificaciones.length
        : null;

    // Últimos 10 días con actividad ordenados cronológicamente
    const tendencia = Array.from(porDiaMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10)
      .map(([key, val]) => ({ key, ...val }));

    const porCuenta = Array.from(porCuentaMap.entries())
      .map(([nombre, d]) => ({ nombre, ...d }))
      .sort((a, b) => b.total - a.total);

    const porEspecialidad = Array.from(porEspMap.entries())
      .map(([nombre, d]) => ({ nombre, ...d }))
      .sort((a, b) => b.total - a.total);

    const topDistritos = Array.from(porDistritoMap.entries())
      .map(([nombre, d]) => ({ nombre, ...d }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    const porTecnico = Array.from(porTecnicoMap.entries())
      .map(([nombre, d]) => ({
        nombre,
        total: d.total,
        finalizadas: d.finalizadas,
        canceladas: d.canceladas,
        tiempoProm:
          d.tiempos.length > 0
            ? Math.round(d.tiempos.reduce((acc, v) => acc + v, 0) / d.tiempos.length)
            : null,
        ratingProm:
          d.ratings.length > 0
            ? d.ratings.reduce((acc, v) => acc + v, 0) / d.ratings.length
            : null,
      }))
      .sort((a, b) => b.finalizadas - a.finalizadas || b.total - a.total);

    return {
      total,
      finalizadas,
      enProceso,
      pendientes,
      canceladas,
      tasaCierre,
      pctCanceladas,
      tiempoPromedioMin,
      ratingPromedio,
      totalEncuestas: calificaciones.length,
      distribucionEstrellas,
      tendencia,
      porCuenta,
      porEspecialidad,
      topDistritos,
      porTecnico,
    };
  }, [ordenesFiltradas]);

  const hayFiltrosActivos =
    periodo !== 'todo' ||
    filtroCuenta !== 'ALL' ||
    filtroEspecialidad !== 'ALL' ||
    filtroTecnico !== 'ALL';

  const limpiarFiltros = () => {
    setPeriodo('todo');
    setFechaDesde('');
    setFechaHasta('');
    setFiltroCuenta('ALL');
    setFiltroEspecialidad('ALL');
    setFiltroTecnico('ALL');
  };

  const etiquetaPeriodo = useMemo(() => {
    switch (periodo) {
      case 'hoy':
        return 'Hoy';
      case '7d':
        return 'Últimos 7 días';
      case 'mes':
        return 'Este mes';
      case 'custom':
        return fechaDesde || fechaHasta
          ? `${fechaDesde || '...'} a ${fechaHasta || '...'}`
          : 'Rango personalizado';
      default:
        return 'Histórico total';
    }
  }, [periodo, fechaDesde, fechaHasta]);

  /* ─────────────── Exportación Resumen Ejecutivo PDF (jsPDF vectorial) ─────────────── */
  const handleExportarPdf = async () => {
    if (ordenesFiltradas.length === 0) {
      toast.error('No hay órdenes en el periodo seleccionado para generar el PDF.');
      return;
    }

    setExportandoPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      let y = 16;

      const checkPage = (espacioNecesario = 14) => {
        if (y + espacioNecesario > pageH - 16) {
          doc.addPage();
          y = 16;
        }
      };

      // Encabezado
      doc.setFillColor(2, 132, 199);
      doc.rect(0, 0, pageW, 24, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.text('24/7 Asistencias Generales — Resumen Operativo', 14, 11);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(
        `Periodo: ${etiquetaPeriodo}  |  Cuenta: ${filtroCuenta === 'ALL' ? 'Todas' : filtroCuenta}  |  Generado: ${formatFechaCorta(new Date())}`,
        14,
        18
      );

      y = 33;
      doc.setTextColor(15, 23, 42);

      // KPIs principales
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Indicadores Clave (KPIs)', 14, y);
      y += 6;

      const kpisPdf = [
        ['Total Órdenes', String(metricas.total)],
        ['Finalizadas', `${metricas.finalizadas} (${metricas.tasaCierre}%)`],
        ['En Proceso / Pend.', `${metricas.enProceso + metricas.pendientes}`],
        ['Canceladas / No Real.', `${metricas.canceladas} (${metricas.pctCanceladas}%)`],
        ['Tiempo Prom. Atención', formatearDuracion(metricas.tiempoPromedioMin)],
        [
          'Satisfacción Real',
          metricas.ratingPromedio !== null
            ? `${metricas.ratingPromedio.toFixed(1)} / 5.0 (${metricas.totalEncuestas})`
            : 'Sin encuestas',
        ],
      ];

      doc.setFontSize(9.5);
      for (let i = 0; i < kpisPdf.length; i += 2) {
        checkPage(10);
        const [l1, v1] = kpisPdf[i];
        const [l2, v2] = kpisPdf[i + 1] || ['', ''];
        doc.setFont('helvetica', 'bold');
        doc.text(`${l1}:`, 14, y);
        doc.setFont('helvetica', 'normal');
        doc.text(v1, 58, y);

        if (l2) {
          doc.setFont('helvetica', 'bold');
          doc.text(`${l2}:`, 108, y);
          doc.setFont('helvetica', 'normal');
          doc.text(v2, 152, y);
        }
        y += 6.5;
      }

      // Desglose por Cuenta
      y += 4;
      checkPage(20);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Órdenes por Cuenta / Aseguradora', 14, y);
      y += 6;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      for (const item of metricas.porCuenta.slice(0, 10)) {
        checkPage(7);
        const pctCierre = item.total > 0 ? Math.round((item.finalizadas / item.total) * 100) : 0;
        doc.text(`• ${item.nombre.slice(0, 34)}`, 16, y);
        doc.text(`${item.total} órdenes  |  ${item.finalizadas} cerradas (${pctCierre}%)`, 95, y);
        y += 5.5;
      }

      // Desglose por Especialidad
      y += 4;
      checkPage(20);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Demanda por Especialidad', 14, y);
      y += 6;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      for (const item of metricas.porEspecialidad.slice(0, 10)) {
        checkPage(7);
        const pct = metricas.total > 0 ? Math.round((item.total / metricas.total) * 100) : 0;
        doc.text(`• ${item.nombre.slice(0, 34)}`, 16, y);
        doc.text(`${item.total} órdenes (${pct}%)`, 95, y);
        y += 5.5;
      }

      // Rendimiento por Técnico
      if (metricas.porTecnico.length > 0) {
        y += 4;
        checkPage(22);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Rendimiento por Técnico', 14, y);
        y += 6;
        doc.setFontSize(8.5);
        doc.text('Técnico', 14, y);
        doc.text('Asig.', 82, y);
        doc.text('Fin.', 102, y);
        doc.text('Canc.', 120, y);
        doc.text('Prom. Aten.', 140, y);
        doc.text('Rating', 175, y);
        y += 2;
        doc.setDrawColor(203, 213, 225);
        doc.line(14, y, pageW - 14, y);
        y += 5;

        doc.setFont('helvetica', 'normal');
        for (const t of metricas.porTecnico) {
          checkPage(7);
          doc.text(t.nombre.slice(0, 32), 14, y);
          doc.text(String(t.total), 82, y);
          doc.text(String(t.finalizadas), 102, y);
          doc.text(String(t.canceladas), 120, y);
          doc.text(formatearDuracion(t.tiempoProm), 140, y);
          doc.text(t.ratingProm !== null ? `${t.ratingProm.toFixed(1)} / 5` : '—', 175, y);
          y += 5.5;
        }
      }

      const hoyIso = formatDiaClave(new Date()).key;
      doc.save(`Resumen_Operativo_247_${hoyIso}.pdf`);
      toast.success('Resumen Ejecutivo PDF descargado.');
    } catch {
      toast.error('No se pudo generar el PDF. Inténtalo nuevamente.');
    } finally {
      setExportandoPdf(false);
    }
  };

  const maxDia = Math.max(1, ...metricas.tendencia.map((d) => d.count));
  const maxCuenta = Math.max(1, ...metricas.porCuenta.map((c) => c.total));
  const maxEsp = Math.max(1, ...metricas.porEspecialidad.map((e) => e.total));
  const maxDistrito = Math.max(1, ...metricas.topDistritos.map((d) => d.total));

  return (
    <div className="w-full min-w-0 space-y-4 lg:space-y-6 pb-6">
      {/* ═══ Cabecera + Exportación ═══ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight lg:text-3xl">
              Métricas y Reportes
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Rendimiento operativo real, cumplimiento por aseguradora y exportación
            </p>
          </div>

          {onOpenPerfil && (
            <button
              type="button"
              onClick={onOpenPerfil}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-100 transition-colors shadow-xs active:scale-95 shrink-0 cursor-pointer text-xs font-bold"
              title="Perfil Administrador"
              aria-label="Perfil Administrador"
            >
              <User className="w-4 h-4 text-sky-600" />
              <span className="hidden sm:inline">Perfil</span>
            </button>
          )}
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleExportarPdf}
            disabled={exportandoPdf || ordenesFiltradas.length === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#0284c7] hover:bg-[#0369a1] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95 text-xs font-bold cursor-pointer"
          >
            {exportandoPdf ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <FileText className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{exportandoPdf ? 'Generando...' : 'Resumen PDF'}</span>
          </button>
        </div>
      </div>

      {/* ═══ Barra de Filtros ═══ */}
      <section className="bg-white rounded-3xl p-4 lg:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 max-w-full">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-slate-400 shrink-0 mr-1">
              <Filter className="w-3.5 h-3.5" />
              Periodo:
            </span>
            {(
              [
                { id: 'hoy', label: 'Hoy' },
                { id: '7d', label: '7 días' },
                { id: 'mes', label: 'Este mes' },
                { id: 'todo', label: 'Todo' },
                { id: 'custom', label: 'Rango' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodo(p.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all shrink-0 cursor-pointer ${
                  periodo === p.id
                    ? 'bg-[#0284c7] text-white border-[#0284c7] shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-sky-700 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpiar
            </button>
          )}
        </div>

        {periodo === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="min-w-0">
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Desde
              </label>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="w-full min-w-0 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Hasta
              </label>
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="w-full min-w-0 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="min-w-0">
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Cuenta / Aseguradora
            </label>
            <select
              value={filtroCuenta}
              onChange={(e) => setFiltroCuenta(e.target.value)}
              className="w-full min-w-0 bg-white border border-slate-300 hover:border-sky-400 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="ALL" className="bg-white text-slate-900">
                Todas las cuentas
              </option>
              {opcionesFiltros.cuentas.map((c) => (
                <option key={c} value={c} className="bg-white text-slate-900">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Especialidad
            </label>
            <select
              value={filtroEspecialidad}
              onChange={(e) => setFiltroEspecialidad(e.target.value)}
              className="w-full min-w-0 bg-white border border-slate-300 hover:border-sky-400 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="ALL" className="bg-white text-slate-900">
                Todas las especialidades
              </option>
              {opcionesFiltros.especialidades.map((e) => (
                <option key={e} value={e} className="bg-white text-slate-900">
                  {e}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Técnico
            </label>
            <select
              value={filtroTecnico}
              onChange={(e) => setFiltroTecnico(e.target.value)}
              className="w-full min-w-0 bg-white border border-slate-300 hover:border-sky-400 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="ALL" className="bg-white text-slate-900">
                Todos los técnicos
              </option>
              {opcionesFiltros.tecnicos.map((t) => (
                <option key={t} value={t} className="bg-white text-slate-900">
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* ═══ 6 KPIs Operativos Reales ═══ */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-4">
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase block truncate">
            Total Órdenes
          </span>
          <p className="text-2xl lg:text-3xl font-black text-slate-900">{metricas.total}</p>
          <span className="inline-flex items-center gap-1 max-w-full text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">
            <TrendingUp className="w-3 h-3 shrink-0" />
            <span className="truncate">{etiquetaPeriodo}</span>
          </span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase block truncate">
            Finalizadas
          </span>
          <p className="text-2xl lg:text-3xl font-black text-emerald-600">{metricas.finalizadas}</p>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            {metricas.tasaCierre}% cierre
          </span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase block truncate">
            Activas / Pend.
          </span>
          <p className="text-2xl lg:text-3xl font-black text-amber-600">
            {metricas.enProceso + metricas.pendientes}
          </p>
          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 truncate">
            <Clock className="w-3 h-3 text-amber-500 shrink-0" />
            {metricas.enProceso} curso · {metricas.pendientes} pend.
          </span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase block truncate">
            Canceladas / No Real.
          </span>
          <p className="text-2xl lg:text-3xl font-black text-rose-600">{metricas.canceladas}</p>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
            <XCircle className="w-3 h-3 shrink-0" />
            {metricas.pctCanceladas}% incidencia
          </span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase block truncate">
            Prom. Atención
          </span>
          <p className="text-2xl lg:text-3xl font-black text-indigo-600 truncate">
            {formatearDuracion(metricas.tiempoPromedioMin)}
          </p>
          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 truncate">
            <Timer className="w-3 h-3 text-indigo-500 shrink-0" />
            Llegada → Cierre
          </span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-1 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase block truncate">
            Satisfacción Real
          </span>
          <p className="text-2xl lg:text-3xl font-black text-slate-900">
            {metricas.ratingPromedio !== null ? `${metricas.ratingPromedio.toFixed(1)} ★` : '—'}
          </p>
          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 truncate">
            <Star className="w-3 h-3 text-amber-500 shrink-0" />
            {metricas.totalEncuestas}{' '}
            {metricas.totalEncuestas === 1 ? 'evaluación' : 'evaluaciones'}
          </span>
        </div>
      </section>

      {/* ═══ Fila 1: Tendencia por Día + Distribución de Satisfacción ═══ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-3xl p-4 lg:p-6 border border-slate-200/80 shadow-xs min-w-0">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Evolución de Órdenes</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Últimos días con actividad en el periodo
              </p>
            </div>
            <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full shrink-0 max-w-[160px] truncate">
              {etiquetaPeriodo}
            </span>
          </div>

          {metricas.tendencia.length > 0 ? (
            <div className="overflow-x-auto no-scrollbar">
              <div className="flex items-end justify-between gap-2 sm:gap-3 h-44 pt-4 min-w-[260px]">
                {metricas.tendencia.map((item) => {
                  const pct = Math.max(8, Math.round((item.count / maxDia) * 100));
                  return (
                    <div
                      key={item.key}
                      className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full min-w-[32px]"
                    >
                      <span className="text-[11px] font-extrabold text-slate-800">
                        {item.count}
                      </span>
                      <div className="w-full max-w-[38px] h-28 bg-slate-100 rounded-t-xl rounded-b-md flex items-end overflow-hidden">
                        <div
                          className="w-full bg-gradient-to-t from-[#0284c7] to-sky-400 rounded-t-xl transition-all duration-300"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-10 text-center">
              No hay órdenes registradas para los filtros seleccionados.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl p-4 lg:p-6 border border-slate-200/80 shadow-xs min-w-0">
          <div className="pb-3 mb-4 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Calidad y Satisfacción del Afiliado</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Basado en las calificaciones reales de Hojas de Servicio cerradas
            </p>
          </div>

          <div className="space-y-3">
            {[5, 4, 3, 2, 1].map((estrella) => {
              const count = metricas.distribucionEstrellas[estrella] || 0;
              const pct =
                metricas.totalEncuestas > 0
                  ? Math.round((count / metricas.totalEncuestas) * 100)
                  : 0;
              return (
                <div key={estrella} className="flex items-center gap-3 text-xs font-bold">
                  <span className="w-9 text-slate-700 shrink-0">{estrella} ★</span>
                  <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-slate-500 font-semibold shrink-0">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══ Fila 2: Por Aseguradora + Por Especialidad ═══ */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-3xl p-4 lg:p-6 border border-slate-200/80 shadow-xs min-w-0">
          <div className="pb-3 mb-4 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Órdenes por Cuenta / Aseguradora</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Volumen y porcentaje de cierre para liquidación
            </p>
          </div>

          {metricas.porCuenta.length > 0 ? (
            <div className="space-y-3.5">
              {metricas.porCuenta.map((item) => {
                const ancho = Math.max(6, Math.round((item.total / maxCuenta) * 100));
                const pctCierre =
                  item.total > 0 ? Math.round((item.finalizadas / item.total) * 100) : 0;
                return (
                  <div key={item.nombre} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800 truncate">{item.nombre}</span>
                      <span className="text-slate-500 font-semibold shrink-0">
                        {item.total} órd. · {pctCierre}% cerradas
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                        style={{ width: `${ancho}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">Sin datos para mostrar.</p>
          )}
        </div>

        <div className="bg-white rounded-3xl p-4 lg:p-6 border border-slate-200/80 shadow-xs min-w-0">
          <div className="pb-3 mb-4 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Demanda por Especialidad</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Servicios más solicitados en el periodo</p>
          </div>

          {metricas.porEspecialidad.length > 0 ? (
            <div className="space-y-3.5">
              {metricas.porEspecialidad.map((item) => {
                const ancho = Math.max(6, Math.round((item.total / maxEsp) * 100));
                const pct =
                  metricas.total > 0 ? Math.round((item.total / metricas.total) * 100) : 0;
                return (
                  <div key={item.nombre} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800 truncate">{item.nombre}</span>
                      <span className="text-slate-500 font-semibold shrink-0">
                        {item.total} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0284c7] rounded-full transition-all duration-300"
                        style={{ width: `${ancho}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">Sin datos para mostrar.</p>
          )}
        </div>
      </section>

      {/* ═══ Fila 3: Rendimiento por Técnico + Top Distritos ═══ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-3xl p-4 lg:p-6 border border-slate-200/80 shadow-xs min-w-0">
          <div className="pb-3 mb-4 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Rendimiento por Técnico</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Productividad, tiempo promedio en domicilio y calificación
            </p>
          </div>

          {metricas.porTecnico.length > 0 ? (
            <>
              {/* Vista móvil: tarjetas limpias sin overflow-x */}
              <div className="md:hidden space-y-2.5">
                {metricas.porTecnico.map((t) => (
                  <div
                    key={t.nombre}
                    className="p-3 rounded-2xl bg-slate-50/90 border border-slate-200/70 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-sky-100 text-sky-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                          {t.nombre.charAt(0).toUpperCase()}
                        </span>
                        <span className="text-xs font-bold text-slate-900 truncate">{t.nombre}</span>
                      </div>
                      <span className="text-xs font-extrabold text-amber-600 shrink-0">
                        {t.ratingProm !== null ? `${t.ratingProm.toFixed(1)} ★` : '—'}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400">Asig.</span>
                        <span className="text-xs font-black text-slate-800">{t.total}</span>
                      </div>
                      <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400">Fin.</span>
                        <span className="text-xs font-black text-emerald-600">{t.finalizadas}</span>
                      </div>
                      <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400">Canc.</span>
                        <span className="text-xs font-black text-rose-600">{t.canceladas}</span>
                      </div>
                      <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400">Prom.</span>
                        <span className="text-[11px] font-black text-indigo-600">
                          {formatearDuracion(t.tiempoProm)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Vista escritorio: tabla */}
              <div className="hidden md:block overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-400">
                      <th className="py-2.5 pr-3">Técnico</th>
                      <th className="py-2.5 px-2 text-center">Asig.</th>
                      <th className="py-2.5 px-2 text-center">Fin.</th>
                      <th className="py-2.5 px-2 text-center">Canc.</th>
                      <th className="py-2.5 px-2 text-center">Prom. Atención</th>
                      <th className="py-2.5 pl-2 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metricas.porTecnico.map((t) => (
                      <tr key={t.nombre} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 pr-3 font-bold text-slate-800">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-full bg-sky-100 text-sky-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                              {t.nombre.charAt(0).toUpperCase()}
                            </span>
                            <span className="truncate max-w-[180px]">{t.nombre}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center font-bold text-slate-700">
                          {t.total}
                        </td>
                        <td className="py-3 px-2 text-center font-extrabold text-emerald-600">
                          {t.finalizadas}
                        </td>
                        <td className="py-3 px-2 text-center font-extrabold text-rose-600">
                          {t.canceladas}
                        </td>
                        <td className="py-3 px-2 text-center font-semibold text-indigo-600">
                          {formatearDuracion(t.tiempoProm)}
                        </td>
                        <td className="py-3 pl-2 text-right font-extrabold text-amber-600">
                          {t.ratingProm !== null ? `${t.ratingProm.toFixed(1)} ★` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">
              Sin técnicos asignados en este filtro.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl p-4 lg:p-6 border border-slate-200/80 shadow-xs min-w-0">
          <div className="pb-3 mb-4 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Top Distritos con Mayor Demanda</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Cobertura geográfica operativa</p>
          </div>

          {metricas.topDistritos.length > 0 ? (
            <div className="space-y-3.5">
              {metricas.topDistritos.map((item) => {
                const ancho = Math.max(6, Math.round((item.total / maxDistrito) * 100));
                const pct =
                  metricas.total > 0 ? Math.round((item.total / metricas.total) * 100) : 0;
                return (
                  <div key={item.nombre} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800 truncate">{item.nombre}</span>
                      <span className="text-slate-500 font-semibold shrink-0">
                        {item.total} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                        style={{ width: `${ancho}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">Sin distritos registrados.</p>
          )}
        </div>
      </section>
    </div>
  );
};
