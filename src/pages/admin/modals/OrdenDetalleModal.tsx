import React, { useState, useEffect } from 'react';
import type {
  ActualizarIdentificadoresRequest,
  ActualizarSugerenciasRequest,
  OrdenDetalleAdmin,
} from '../../../types';
import { X, Phone, Clock, AlertCircle, FileText, Pencil, Check, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { formatearFechaHora, getBadgeConfig } from '../utils';
import { EvidenciasGaleria } from '../../../components';
import { adminApi } from '../../../api';
import { useModalBackButton } from '../../../hooks';
import { toast } from 'sonner';

interface OrdenDetalleModalProps {
  orden: OrdenDetalleAdmin | null;
  onClose: () => void;
  onVerHojaServicio: () => void;
  onAnularOrden: () => void;
  onReaperturarOrden?: (orden: OrdenDetalleAdmin) => void;
  onActualizarObservacion?: (ordenId: number, nuevaObservacion: string) => Promise<void>;
  onActualizarIdentificadores?: (
    ordenId: number,
    data: ActualizarIdentificadoresRequest
  ) => Promise<OrdenDetalleAdmin | void>;
  onActualizarSugerencias?: (
    ordenId: number,
    data: ActualizarSugerenciasRequest
  ) => Promise<OrdenDetalleAdmin | void>;
  onEditarAfiliado?: (orden: OrdenDetalleAdmin) => void;
}

export const OrdenDetalleModal: React.FC<OrdenDetalleModalProps> = ({
  orden,
  onClose,
  onVerHojaServicio,
  onAnularOrden,
  onReaperturarOrden,
  onActualizarObservacion,
  onActualizarIdentificadores,
  onActualizarSugerencias,
  onEditarAfiliado,
}) => {
  const [editandoObs, setEditandoObs] = useState(false);
  const [observacionTexto, setObservacionTexto] = useState('');
  const [guardandoObs, setGuardandoObs] = useState(false);
  const [editandoIdentificadores, setEditandoIdentificadores] = useState(false);
  const [casoTexto, setCasoTexto] = useState('');
  const [otTexto, setOtTexto] = useState('');
  const [guardandoIdentificadores, setGuardandoIdentificadores] = useState(false);
  const [errorIdentificadores, setErrorIdentificadores] = useState<string | null>(null);
  const [editandoSugerencias, setEditandoSugerencias] = useState(false);
  const [sugerenciasTexto, setSugerenciasTexto] = useState('');
  const [guardandoSugerencias, setGuardandoSugerencias] = useState(false);

  useModalBackButton(Boolean(orden), onClose);

  const sugerenciasActuales = orden?.hojaServicio?.sugerencias ?? '';

  useEffect(() => {
    setEditandoObs(false);
    setObservacionTexto(orden?.motivoCancelacion || '');
    setEditandoIdentificadores(false);
    setCasoTexto(orden?.numeroCaso || '');
    setOtTexto(orden?.numeroOt || '');
    setErrorIdentificadores(null);
    setEditandoSugerencias(false);
    setSugerenciasTexto(orden?.hojaServicio?.sugerencias ?? '');
  }, [
    orden?.id,
    orden?.motivoCancelacion,
    orden?.numeroCaso,
    orden?.numeroOt,
    orden?.hojaServicio?.sugerencias,
  ]);

  if (!orden) return null;

  const badge = getBadgeConfig(orden.estado);
  const direccion =
    orden.direccion ||
    orden.afiliadoDireccion ||
    orden.cliente?.direccion ||
    (orden as any).direccionAfiliado ||
    'Av. Central 120';
  const distrito =
    orden.distrito ||
    orden.afiliadoDistrito ||
    orden.cliente?.distrito ||
    (orden as any).distritoAfiliado ||
    '';
  const referencia =
    (orden as any).referencia ||
    orden.cliente?.referencia ||
    (orden as any).referenciaAfiliado ||
    '';
  const fechaTexto = formatearFechaHora(
    orden.fechaPactada || orden.fechaProgramada || orden.fechaAsignacion || orden.fechaCreacion
  );
  const cuentaNombre = orden.cuentaNombre || orden.cuenta?.nombre;
  const tecnicoNombre =
    orden.tecnico?.nombre ||
    orden.tecnicoNombre ||
    orden.nombreTecnico ||
    orden.tecnico?.nombreCompleto;

  const isMockUrl = (url?: string | null) =>
    !url ||
    url.includes('images.unsplash.com') ||
    url.includes('placeholder');

  const fotoInicialEfectiva =
    orden.fotoInicialUrl ||
    orden.hojaServicio?.fotoInicialUrl ||
    orden.hojaServicio?.fotoAntesUrl ||
    null;

  const fotoFinalEfectiva =
    orden.fotoFinalUrl ||
    orden.hojaServicio?.fotoFinalUrl ||
    orden.hojaServicio?.fotoDespuesUrl ||
    null;

  const fotosEvidencia: string[] = [
    fotoInicialEfectiva,
    fotoFinalEfectiva,
    ...(orden.fotosEvidencia || []),
    ...(orden.hojaServicio?.fotosEvidencia || []),
  ].filter((url, index, arr): url is string => Boolean(url && url.trim() && !isMockUrl(url) && arr.indexOf(url) === index));

  const handleGuardarObservacion = async () => {
    const limpio = observacionTexto.trim();
    if (!limpio) {
      toast.error('La observación no puede estar vacía.');
      return;
    }

    setGuardandoObs(true);
    try {
      if (onActualizarObservacion) {
        await onActualizarObservacion(orden.id, limpio);
      } else {
        await adminApi.actualizarObservacionCancelacion(orden.id, limpio);
      }
      setEditandoObs(false);
      toast.success('Observación de cancelación actualizada correctamente.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Error al guardar la observación.');
    } finally {
      setGuardandoObs(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto border border-slate-100">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <span className="font-black text-lg text-slate-900">
            #{orden.codigoOrden}
          </span>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Estado</span>
            <div className="mt-1">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${badge.className}`}>
                {orden.estado === 'CANCELADA' ? 'Cancelada (Asistido No Realizado)' : badge.label}
              </span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Servicio</span>
            <p className="font-bold text-slate-900 text-sm mt-0.5">{orden.tipoServicio}</p>
          </div>

          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-2 flex-1 min-w-0">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Cuenta</span>
                  <span className="text-xs font-bold text-emerald-700 truncate block">
                    {cuentaNombre || 'General'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">N° Caso (Asistencia)</span>
                  <span className="text-xs font-bold text-slate-800 truncate block">
                    {orden.numeroCaso || '-'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">N° OT</span>
                  <span className="text-xs font-bold text-blue-700 truncate block">
                    {orden.numeroOt || '-'}
                  </span>
                </div>
              </div>
              {onActualizarIdentificadores && !editandoIdentificadores && (
                <button
                  type="button"
                  onClick={() => {
                    setCasoTexto(orden.numeroCaso || '');
                    setOtTexto(orden.numeroOt || '');
                    setErrorIdentificadores(null);
                    setEditandoIdentificadores(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 text-sky-700 border border-slate-200 hover:border-sky-200 text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                  title="Editar Asistencia (N° Caso) y N° OT"
                >
                  <Pencil className="w-3 h-3" />
                  Editar
                </button>
              )}
            </div>

            {editandoIdentificadores && (
              <div className="pt-2.5 border-t border-slate-200/80 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      N° Caso (Asistencia) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={casoTexto}
                      onChange={(e) => setCasoTexto(e.target.value)}
                      placeholder="Ej. CAS-2026-001"
                      className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      N° OT <span className="text-slate-400 font-normal">(Opcional)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={otTexto}
                      onChange={(e) => setOtTexto(e.target.value)}
                      placeholder="Ej. OT-001"
                      className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    />
                  </div>
                </div>

                {errorIdentificadores && (
                  <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errorIdentificadores}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={guardandoIdentificadores}
                    onClick={() => {
                      setEditandoIdentificadores(false);
                      setErrorIdentificadores(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={guardandoIdentificadores}
                    onClick={async () => {
                      const casoLimpio = casoTexto.trim();
                      if (!casoLimpio) {
                        setErrorIdentificadores('El Número de Caso (Asistencia) es obligatorio.');
                        return;
                      }
                      setGuardandoIdentificadores(true);
                      setErrorIdentificadores(null);
                      try {
                        await onActualizarIdentificadores?.(orden.id, {
                          numeroCaso: casoLimpio,
                          numeroOt: otTexto.trim() || undefined,
                        });
                        toast.success('Asistencia y OT actualizados correctamente');
                        setEditandoIdentificadores(false);
                      } catch (err: any) {
                        const data = err?.response?.data;
                        const msg =
                          data?.message ||
                          data?.mensaje ||
                          data?.error ||
                          'No se pudieron actualizar los identificadores.';
                        setErrorIdentificadores(msg);
                      } finally {
                        setGuardandoIdentificadores(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {guardandoIdentificadores ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    {guardandoIdentificadores ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Cliente Afiliado</span>
              {onEditarAfiliado && orden.afiliadoId && (
                <button
                  type="button"
                  onClick={() => onEditarAfiliado(orden)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-sky-50 border border-sky-100 hover:border-sky-300 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
                  title="Editar o completar DNI y teléfono del afiliado"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Editar datos</span>
                </button>
              )}
            </div>
            <p className="font-bold text-slate-900 mt-0.5">
              {orden.afiliadoNombre || (orden as any).nombreAfiliado || 'Carlos Mendoza'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              DNI: {orden.dniAfiliado?.trim() || 'No registrado'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {orden.afiliadoTelefono || orden.telefonoAfiliado || 'Sin teléfono'}
            </p>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Dirección de Atención</span>
            <p className="font-medium text-slate-700 text-xs mt-0.5">
              {direccion}
              {distrito ? ` - ${distrito}` : ''}
            </p>
            {referencia && (
              <p className="text-[11px] text-slate-400 mt-0.5">
                Ref: {referencia}
              </p>
            )}
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Fecha y Hora</span>
            <p className="font-medium text-slate-700 text-xs mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{fechaTexto}</span>
            </p>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Técnico Asignado</span>
            <p className="text-xs mt-0.5">
              {!tecnicoNombre ? (
                <span className="text-slate-400 font-medium">Sin asignar</span>
              ) : (
                <span className="font-bold text-sky-600">
                  {tecnicoNombre.toLowerCase().startsWith('téc') ? tecnicoNombre : `Téc. ${tecnicoNombre}`}
                </span>
              )}
            </p>
          </div>

          {/* Bloque: EVIDENCIAS DEL SERVICIO (FOTOS) */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
              EVIDENCIAS DEL SERVICIO
            </span>
            <EvidenciasGaleria
              fotos={fotosEvidencia}
              fotoInicialUrl={fotoInicialEfectiva}
              fotoFinalUrl={fotoFinalEfectiva}
            />
          </div>
        </div>

        {/* Bloque destacado si la orden está Cancelada (Asistido No Realizado) */}
        {orden.estado === 'CANCELADA' && (
          <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 text-xs text-slate-700 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-extrabold text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>Estado: Cancelada (Asistido No Realizado)</span>
              </div>
              {!editandoObs && (
                <button
                  type="button"
                  onClick={() => {
                    setObservacionTexto(orden.motivoCancelacion || '');
                    setEditandoObs(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-white border border-slate-200 hover:border-sky-300 px-2.5 py-1 rounded-lg shadow-2xs transition-all cursor-pointer"
                  title="Editar observación"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Editar observación</span>
                </button>
              )}
            </div>

            {editandoObs ? (
              <div className="space-y-2 pt-1">
                <label className="block text-[11px] font-bold text-amber-900">
                  Motivo / Observación:
                </label>
                <textarea
                  rows={3}
                  value={observacionTexto}
                  onChange={(e) => setObservacionTexto(e.target.value)}
                  placeholder="Ingresa o corrige la observación de cancelación..."
                  className="w-full p-2.5 bg-white border border-amber-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={guardandoObs}
                    onClick={() => {
                      setEditandoObs(false);
                      setObservacionTexto(orden.motivoCancelacion || '');
                    }}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold text-[11px] rounded-lg transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={guardandoObs || !observacionTexto.trim()}
                    onClick={handleGuardarObservacion}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[11px] rounded-lg shadow-xs transition-all disabled:opacity-50"
                  >
                    {guardandoObs ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Guardar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900">Motivo / Observación:</span>{' '}
                {orden.motivoCancelacion || 'Sin observación registrada'}
              </p>
            )}

            {orden.fechaCancelacion && (
              <p className="text-[10px] text-slate-500">
                Fecha de registro: {new Date(orden.fechaCancelacion).toLocaleString('es-PE')}
              </p>
            )}
          </div>
        )}

        {/* Botón Reaperturar Servicio si la orden está en estado Cancelada / Asistido No Realizado */}
        {(orden.estado === 'CANCELADA' || (orden.estado as string) === 'ASISTIDO_NO_REALIZADO') &&
          onReaperturarOrden && (
            <button
              type="button"
              onClick={() => onReaperturarOrden(orden)}
              className="w-full py-3 bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs rounded-2xl transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reaperturar Servicio</span>
            </button>
          )}

        {/* Bloque de Sugerencia / Recomendación de la Hoja de Servicio (editable/borrable) */}
        {(orden.estado === 'FINALIZADA' || Boolean(orden.hojaServicio)) && (
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 text-xs text-slate-700 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                Sugerencia / Recomendación (Hoja de Servicio)
              </span>
              {onActualizarSugerencias && !editandoSugerencias && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {sugerenciasActuales.trim() && (
                    <button
                      type="button"
                      disabled={guardandoSugerencias}
                      onClick={async () => {
                        setGuardandoSugerencias(true);
                        try {
                          await onActualizarSugerencias(orden.id, { sugerencias: '' });
                          setSugerenciasTexto('');
                          toast.success('Sugerencia borrada de la Hoja de Servicio');
                        } catch (err: any) {
                          const data = err?.response?.data;
                          toast.error(
                            data?.message || data?.mensaje || 'No se pudo borrar la sugerencia.'
                          );
                        } finally {
                          setGuardandoSugerencias(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 text-[11px] font-bold transition-colors disabled:opacity-60 cursor-pointer"
                      title="Borrar sugerencia de la Hoja de Servicio"
                    >
                      {guardandoSugerencias ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Trash2 className="w-3 h-3" />
                      )}
                      <span>Borrar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={guardandoSugerencias}
                    onClick={() => {
                      setSugerenciasTexto(sugerenciasActuales);
                      setEditandoSugerencias(true);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-slate-200 hover:border-sky-200 text-[11px] font-bold transition-colors cursor-pointer"
                    title="Editar sugerencia de la Hoja de Servicio"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Editar</span>
                  </button>
                </div>
              )}
            </div>

            {editandoSugerencias ? (
              <div className="space-y-2 pt-0.5">
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={sugerenciasTexto}
                  onChange={(e) => setSugerenciasTexto(e.target.value)}
                  placeholder="Deja vacío para quitar la sugerencia de la Hoja de Servicio..."
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 resize-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={guardandoSugerencias}
                    onClick={() => {
                      setEditandoSugerencias(false);
                      setSugerenciasTexto(sugerenciasActuales);
                    }}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold text-[11px] rounded-lg transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={guardandoSugerencias}
                    onClick={async () => {
                      setGuardandoSugerencias(true);
                      try {
                        const limpio = sugerenciasTexto.trim();
                        await onActualizarSugerencias?.(orden.id, { sugerencias: limpio });
                        setEditandoSugerencias(false);
                        toast.success(
                          limpio
                            ? 'Sugerencia actualizada correctamente'
                            : 'Sugerencia borrada de la Hoja de Servicio'
                        );
                      } catch (err: any) {
                        const data = err?.response?.data;
                        toast.error(
                          data?.message || data?.mensaje || 'No se pudo actualizar la sugerencia.'
                        );
                      } finally {
                        setGuardandoSugerencias(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[11px] rounded-lg shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {guardandoSugerencias ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Guardar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                {sugerenciasActuales.trim() ? (
                  sugerenciasActuales
                ) : (
                  <span className="text-slate-400 italic">Sin sugerencias registradas</span>
                )}
              </p>
            )}
          </div>
        )}

        {/* Botón Ver Hoja de Servicio Oficial si la orden está finalizada */}
        {orden.estado === 'FINALIZADA' && (
          <button
            type="button"
            onClick={onVerHojaServicio}
            className="w-full py-3 bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs rounded-2xl transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4" />
            <span>Ver Hoja de Servicio</span>
          </button>
        )}

        {/* Botón Anular Orden: disponible si la orden NO está finalizada ni cancelada */}
        {orden.estado !== 'FINALIZADA' && orden.estado !== 'CANCELADA' && (
          <button
            type="button"
            onClick={onAnularOrden}
            className="w-full text-red-600 hover:bg-red-50 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
          >
            Anular Orden
          </button>
        )}

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-2xl transition-colors"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
};

