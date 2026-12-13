import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { materialApi, tecnicoApi } from '../../api';
import { useOrdenes } from '../../context/OrdenesContext';
import { TecnicoLayout, OrderStepper } from '../../components/tecnico';
import type { OrdenResumenTecnico, MaterialCatalogo, MaterialConsumido } from '../../types';
import {
  ChevronLeft,
  Plus,
  Trash2,
  Minus,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
  Package,
  Search,
  X,
  Pencil,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatearHoraLocal } from '../../utils/dateFormatter';
import { useModalBackButton } from '../../hooks';

interface BorradorAtencion {
  evaluacion: string;
  solucion: string;
  sugerencias: string;
  dniAfiliado?: string;
  materialesSeleccionados: Array<{
    materialId: number | null;
    descripcion: string;
    cantidad: number;
    esPersonalizado: boolean;
  }>;
}

// Sanitiza una lista de materiales conservando ítems del catálogo y personalizados válidos, unificando duplicados
const sanitizarMateriales = (
  items: Array<{ materialId: number | null; descripcion: string; cantidad: number; esPersonalizado: boolean }>
) => {
  const resultado: Array<{ materialId: number | null; descripcion: string; cantidad: number; esPersonalizado: boolean }> = [];

  for (const item of items) {
    const cantidad = Math.max(1, item.cantidad || 1);

    if (item.esPersonalizado || item.materialId == null || item.materialId <= 0) {
      const descLimpia = (item.descripcion || '').trim().slice(0, 150);
      if (!descLimpia) continue;

      const existing = resultado.find(
        (r) => r.esPersonalizado && r.descripcion.toLowerCase() === descLimpia.toLowerCase()
      );
      if (existing) {
        existing.cantidad += cantidad;
      } else {
        resultado.push({
          materialId: null,
          descripcion: descLimpia,
          cantidad,
          esPersonalizado: true,
        });
      }
      continue;
    }

    const existing = resultado.find((r) => !r.esPersonalizado && r.materialId === item.materialId);
    if (existing) {
      existing.cantidad += cantidad;
    } else {
      resultado.push({
        materialId: item.materialId,
        descripcion: '',
        cantidad,
        esPersonalizado: false,
      });
    }
  }

  return resultado;
};

export const AtencionTecnica: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { actualizarOrdenLocal, invalidarCache } = useOrdenes();

  const [orden, setOrden] = useState<OrdenResumenTecnico | null>(
    (location.state as { orden?: OrdenResumenTecnico })?.orden || null
  );

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    tecnicoApi
      .getDetalleOrden(Number(id))
      .then((data) => {
        if (!mounted || !data) return;
        setOrden((prev) => ({
          ...prev,
          ...data,
          fechaLlegada: data.fechaLlegada || data.horaLlegada || prev?.fechaLlegada,
          horaLlegada: formatearHoraLocal(data.fechaLlegada || data.horaLlegada || prev?.fechaLlegada || prev?.horaLlegada),
        }));
        actualizarOrdenLocal(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [id]);

  const [catalogo, setCatalogo] = useState<MaterialCatalogo[]>([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState<boolean>(true);
  const [modalAnulacionOpen, setModalAnulacionOpen] = useState(false);
  const [motivoAnulacion, setMotivoAnulacion] = useState('');
  const [anulando, setAnulando] = useState(false);

  useModalBackButton(modalAnulacionOpen, () => {
    if (!anulando) setModalAnulacionOpen(false);
  });

  // 1 & 2. Clave dinámica por orden y carga del estado inicial desde localStorage
  const ordenId = id || orden?.id || '1';
  const DRAFT_KEY = `borrador_atencion_${ordenId}`;

  const [evaluacion, setEvaluacion] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`borrador_atencion_${id || '1'}`);
      if (saved) {
        const parsed: BorradorAtencion = JSON.parse(saved);
        return parsed.evaluacion || '';
      }
    } catch (e) {
      console.error('Error cargando borrador de evaluación:', e);
    }
    return '';
  });

  const [solucion, setSolucion] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`borrador_atencion_${id || '1'}`);
      if (saved) {
        const parsed: BorradorAtencion = JSON.parse(saved);
        return parsed.solucion || '';
      }
    } catch (e) {
      console.error('Error cargando borrador de solución:', e);
    }
    return '';
  });

  const [sugerencias, setSugerencias] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`borrador_atencion_${id || '1'}`);
      if (saved) {
        const parsed: BorradorAtencion = JSON.parse(saved);
        return parsed.sugerencias || '';
      }
    } catch (e) {
      console.error('Error cargando borrador de sugerencias:', e);
    }
    return '';
  });

  const [evaluacionTouched, setEvaluacionTouched] = useState<boolean>(false);
  const [solucionTouched, setSolucionTouched] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const evaluacionError = useMemo(() => {
    if (!evaluacionTouched) return null;
    if (!evaluacion.trim()) return 'La evaluación de la avería es obligatoria.';
    if (evaluacion.trim().length < 8) return 'Ingresa una descripción más detallada (mínimo 8 caracteres).';
    return null;
  }, [evaluacion, evaluacionTouched]);

  const solucionError = useMemo(() => {
    if (!solucionTouched) return null;
    if (!solucion.trim()) return 'El detalle de la solución aplicada es obligatorio.';
    if (solucion.trim().length < 8) return 'Ingresa una descripción más detallada (mínimo 8 caracteres).';
    return null;
  }, [solucion, solucionTouched]);

  const [materialesSeleccionados, setMaterialesSeleccionados] = useState<
    Array<{ materialId: number | null; descripcion: string; cantidad: number; esPersonalizado: boolean }>
  >(() => {
    try {
      const saved = localStorage.getItem(`borrador_atencion_${id || '1'}`);
      if (saved) {
        const parsed: BorradorAtencion = JSON.parse(saved);
        if (Array.isArray(parsed.materialesSeleccionados)) {
          return sanitizarMateriales(parsed.materialesSeleccionados);
        }
      }
    } catch (e) {
      console.error('Error cargando borrador de materiales seleccionados:', e);
    }
    return [];
  });


  // 3. Auto-guardado en tiempo real en localStorage (persiste array vacío [] sin cadenas fantasma)
  useEffect(() => {
    const draftData: BorradorAtencion = {
      evaluacion,
      solucion,
      sugerencias,
      materialesSeleccionados,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
    } catch (e) {
      console.error('Error guardando borrador en localStorage:', e);
    }
  }, [evaluacion, solucion, sugerencias, materialesSeleccionados, DRAFT_KEY]);

  useEffect(() => {
    let cancelado = false;
    const fetchMateriales = async () => {
      setCargandoCatalogo(true);
      try {
        const data = await materialApi.getMateriales(undefined, orden?.tipoServicio);
        if (!cancelado && data && data.length > 0) {
          const mapeados = data
            .filter((m) => m.activo !== false)
            .map((m) => ({
              id: m.id,
              nombre: `${m.nombre} (${m.unidad || 'Unidad'})`,
              activo: m.activo,
            }));
          setCatalogo(mapeados);
          setCargandoCatalogo(false);
          return;
        }
      } catch (err) {
        console.warn('Error al obtener materiales por especialidad:', err);
      }

      // Si no hay filtro por especialidad o devolvió vacío, consultar materiales activos creados por el admin
      try {
        const todosMateriales = await materialApi.getMateriales();
        if (!cancelado) {
          const mapeados = (todosMateriales || [])
            .filter((m) => m.activo !== false)
            .map((m) => ({
              id: m.id,
              nombre: `${m.nombre} (${m.unidad || 'Unidad'})`,
              activo: m.activo,
            }));
          setCatalogo(mapeados);
        }
      } catch (err) {
        console.warn('Error al obtener catálogo de materiales del administrador:', err);
        if (!cancelado) {
          setCatalogo([]);
        }
      } finally {
        if (!cancelado) {
          setCargandoCatalogo(false);
        }
      }
    };

    void fetchMateriales();
    return () => {
      cancelado = true;
    };
  }, [orden?.tipoServicio]);

  const [busquedaMaterial, setBusquedaMaterial] = useState<string>('');
  const [editandoIdx, setEditandoIdx] = useState<number | null>(null);
  const [textoEdicion, setTextoEdicion] = useState<string>('');

  // Limpiar únicamente ítems de catálogo cuyo ID ya no exista; conservar siempre los personalizados
  useEffect(() => {
    if (cargandoCatalogo) return;
    const validIds = new Set(catalogo.map((c) => c.id));
    setMaterialesSeleccionados((prev) => {
      const filtrados = prev.filter(
        (m) => m.esPersonalizado || (m.materialId !== null && validIds.has(m.materialId))
      );
      return filtrados.length === prev.length ? prev : filtrados;
    });
  }, [catalogo, cargandoCatalogo]);

  const handleQuickAddCatalogo = (catId: number) => {
    const catObj = catalogo.find((c) => c.id === catId);
    if (!catObj) return;

    setMaterialesSeleccionados((prev) => {
      const idxExistente = prev.findIndex((m) => !m.esPersonalizado && m.materialId === catId);
      if (idxExistente !== -1) {
        return prev.map((m, idx) =>
          idx === idxExistente ? { ...m, cantidad: m.cantidad + 1 } : m
        );
      }
      return [
        ...prev,
        {
          materialId: catId,
          descripcion: '',
          cantidad: 1,
          esPersonalizado: false,
        },
      ];
    });
  };

  const handleAgregarPersonalizado = (texto?: string) => {
    const descLimpia = (texto ?? busquedaMaterial).trim().slice(0, 150);
    if (!descLimpia) return;

    // Si coincide exactamente con un ítem del catálogo, sumarlo como catálogo
    const coincidenciaCat = catalogo.find(
      (c) =>
        c.nombre.trim().toLowerCase() === descLimpia.toLowerCase() ||
        c.nombre.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase() === descLimpia.toLowerCase()
    );
    if (coincidenciaCat) {
      handleQuickAddCatalogo(coincidenciaCat.id);
      setBusquedaMaterial('');
      return;
    }

    setMaterialesSeleccionados((prev) => {
      const idxExistente = prev.findIndex(
        (m) => m.esPersonalizado && m.descripcion.trim().toLowerCase() === descLimpia.toLowerCase()
      );
      if (idxExistente !== -1) {
        return prev.map((m, idx) =>
          idx === idxExistente ? { ...m, cantidad: m.cantidad + 1 } : m
        );
      }
      return [
        ...prev,
        {
          materialId: null,
          descripcion: descLimpia,
          cantidad: 1,
          esPersonalizado: true,
        },
      ];
    });
    setBusquedaMaterial('');
  };

  const handleIniciarEdicion = (index: number) => {
    const item = materialesSeleccionados[index];
    if (!item || !item.esPersonalizado) return;
    setEditandoIdx(index);
    setTextoEdicion(item.descripcion);
  };

  const handleCancelarEdicion = () => {
    setEditandoIdx(null);
    setTextoEdicion('');
  };

  const handleGuardarEdicion = (index: number) => {
    const descLimpia = textoEdicion.trim().slice(0, 150);
    if (!descLimpia) {
      handleCancelarEdicion();
      return;
    }

    const coincidenciaCat = catalogo.find(
      (c) =>
        c.nombre.trim().toLowerCase() === descLimpia.toLowerCase() ||
        c.nombre.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase() === descLimpia.toLowerCase()
    );

    setMaterialesSeleccionados((prev) => {
      const actualizados = prev.map((m, i) => {
        if (i !== index) return m;
        if (coincidenciaCat) {
          return {
            materialId: coincidenciaCat.id,
            descripcion: '',
            cantidad: m.cantidad,
            esPersonalizado: false,
          };
        }
        return {
          ...m,
          materialId: null,
          descripcion: descLimpia,
          esPersonalizado: true,
        };
      });
      return sanitizarMateriales(actualizados);
    });

    setEditandoIdx(null);
    setTextoEdicion('');
  };

  const handleRemoveMaterial = (index: number) => {
    setMaterialesSeleccionados((prev) => prev.filter((_, i) => i !== index));
    if (editandoIdx !== null) {
      setEditandoIdx(null);
      setTextoEdicion('');
    }
  };

  const handleCambiarCantidad = (index: number, nuevaCantidad: number) => {
    if (nuevaCantidad <= 0) {
      handleRemoveMaterial(index);
      return;
    }
    setMaterialesSeleccionados((prev) =>
      prev.map((m, i) => (i === index ? { ...m, cantidad: nuevaCantidad } : m))
    );
  };

  const catalogoFiltrado = useMemo(() => {
    const q = busquedaMaterial.trim().toLowerCase();
    if (!q) return catalogo;
    return catalogo.filter((c) => c.nombre.toLowerCase().includes(q));
  }, [catalogo, busquedaMaterial]);

  const textoNuevoMaterial = busquedaMaterial.trim().slice(0, 150);
  const coincideExactoCatalogo = useMemo(() => {
    const q = textoNuevoMaterial.toLowerCase();
    if (!q) return false;
    return catalogo.some(
      (c) =>
        c.nombre.trim().toLowerCase() === q ||
        c.nombre.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase() === q
    );
  }, [catalogo, textoNuevoMaterial]);

  const totalUnidadesMateriales = useMemo(
    () => materialesSeleccionados.reduce((acc, m) => acc + (m.cantidad || 1), 0),
    [materialesSeleccionados]
  );

  // 4. Navegación a la siguiente pantalla (Firma y Validación)
  const handleContinuar = (e: React.FormEvent) => {
    e.preventDefault();

    setEvaluacionTouched(true);
    setSolucionTouched(true);

    if (!evaluacion.trim() || evaluacion.trim().length < 8) {
      toast.error('Por favor completa la evaluación de la avería antes de continuar.');
      return;
    }

    if (!solucion.trim() || solucion.trim().length < 8) {
      toast.error('Por favor completa el detalle de la solución aplicada antes de continuar.');
      return;
    }

    setSubmitting(true);

    // Sanitizar cualquier duplicado residual antes de procesar
    const materialesLimpios = sanitizarMateriales(materialesSeleccionados);
    if (materialesLimpios.length !== materialesSeleccionados.length) {
      setMaterialesSeleccionados(materialesLimpios);
    }

    // Estructurar array de materiales (catálogo + personalizados) para Spring Boot
    const listaMateriales: MaterialConsumido[] = materialesLimpios.map((m) =>
      m.esPersonalizado
        ? {
            materialId: null,
            descripcion: m.descripcion.trim(),
            cantidad: m.cantidad,
          }
        : {
            materialId: m.materialId,
            descripcion: null,
            cantidad: m.cantidad,
          }
    );

    // Navegar al paso 5: Validación y Cierre garantizando la transferencia de datos
    navigate(`/tecnico/ordenes/${id}/cierre`, {
      state: {
        orden: orden || {
          id: Number(id),
          codigoOrden: 'ORD-2026-001',
          tipoServicio: 'Mantenimiento Eléctrico Preventivo',
          nombreAfiliado: 'Carlos Mendoza Paredes',
          direccion: 'Av. Central 120',
          distrito: 'Villa El Salvador',
          estado: 'EN_DOMICILIO',
        },
        formulario: {
          evaluacionAveria: evaluacion || 'Avería eléctrica identificada en el circuito principal.',
          detalleSolucion: solucion || 'Se realizó mantenimiento preventivo y reemplazo de componentes defectuosos.',
          sugerencias: sugerencias || 'Evitar sobrecargar las tomas y realizar revisión periódica.',
          dniAfiliado: orden?.dniAfiliado || undefined,
          materiales: listaMateriales,
        },
      },
    });
  };

  const handleConfirmarAsistidoNoRealizado = async (e: React.FormEvent) => {
    e.preventDefault();
    const motivoLimpio = motivoAnulacion.trim();
    if (!motivoLimpio) {
      toast.error('Por favor indica el motivo por el cual no se concretó el servicio.');
      return;
    }

    const numericId = Number(id || orden?.id || 1);
    setAnulando(true);
    try {
      const cancelada = await tecnicoApi.registrarAsistidoNoRealizado(numericId, motivoLimpio);
      actualizarOrdenLocal({
        id: numericId,
        estado: 'CANCELADA',
        motivoCancelacion: cancelada?.motivoCancelacion || motivoLimpio,
        fechaCancelacion: cancelada?.fechaCancelacion || new Date().toISOString(),
      });
      invalidarCache();
      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem(`borrador_atencion_${numericId}`);
      setModalAnulacionOpen(false);
      toast.success('Servicio registrado como Asistido No Realizado');
      navigate('/tecnico/ordenes', { replace: true });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.mensaje ||
        'No se pudo anular la orden. Inténtalo nuevamente.';
      toast.error(msg);
    } finally {
      setAnulando(false);
    }
  };

  const codigo = orden ? `#${orden.codigoOrden}` : '#ORD-2026-001';
  const horaLlegada = formatearHoraLocal(orden?.fechaLlegada || orden?.horaLlegada);

  return (
    <TecnicoLayout activeTab="ordenes">
      <div className="px-5 pt-5 space-y-4">
        {/* Cabecera con botón atrás y código (los datos no se borran al presionar atrás) */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/tecnico/ordenes/${id}`)}
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 text-slate-800 hover:text-[#0ea5e9] transition-colors rounded-full focus:outline-none"
            aria-label="Volver"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
          </button>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            {codigo}
          </h1>
        </div>

        {/* Stepper (Paso 2: En atención técnica activo) */}
        <OrderStepper currentStep={2} />

        {/* Tarjeta Formulario de Atención */}
        <form onSubmit={handleContinuar} className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            {/* Badge de Estado y Título */}
            <div>
              <span className="inline-block px-3 py-1 bg-amber-100 text-amber-800 font-bold text-xs rounded-full border border-amber-200/60">
                En atención técnica
              </span>
              <h2 className="text-lg font-extrabold text-slate-900 mt-2 leading-snug">
                {orden?.tipoServicio || 'Mantenimiento Eléctrico Preventivo'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Llegada registrada: {horaLlegada}
              </p>
            </div>

            {/* EVALUACIÓN */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  EVALUACIÓN <span className="text-rose-500">*</span>
                </label>
                {evaluacionError && (
                  <span className="text-[10px] text-rose-500 font-semibold">Obligatorio</span>
                )}
              </div>
              <textarea
                required
                rows={3}
                value={evaluacion}
                onChange={(e) => setEvaluacion(e.target.value)}
                onBlur={() => setEvaluacionTouched(true)}
                placeholder="Describe la avería ..."
                className={`w-full p-3 bg-white border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none resize-none transition-all ${
                  evaluacionError
                    ? 'border-rose-400 ring-1 ring-rose-400 focus:ring-rose-500'
                    : 'border-slate-200 focus:ring-2 focus:ring-[#0ea5e9]'
                }`}
              />
              {evaluacionError && (
                <p className="text-rose-500 text-xs mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{evaluacionError}</span>
                </p>
              )}
            </div>

            {/* DETALLE DE SOLUCIÓN */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  DETALLE DE SOLUCIÓN <span className="text-rose-500">*</span>
                </label>
                {solucionError && (
                  <span className="text-[10px] text-rose-500 font-semibold">Obligatorio</span>
                )}
              </div>
              <textarea
                required
                rows={3}
                value={solucion}
                onChange={(e) => setSolucion(e.target.value)}
                onBlur={() => setSolucionTouched(true)}
                placeholder="Detalla la solución aplicada ..."
                className={`w-full p-3 bg-white border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none resize-none transition-all ${
                  solucionError
                    ? 'border-rose-400 ring-1 ring-rose-400 focus:ring-rose-500'
                    : 'border-slate-200 focus:ring-2 focus:ring-[#0ea5e9]'
                }`}
              />
              {solucionError && (
                <p className="text-rose-500 text-xs mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{solucionError}</span>
                </p>
              )}
            </div>

            {/* MATERIALES EMPLEADOS — Propuesta 1: Bento Limpio + Acción Integrada + Edición Inline */}
            <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-3.5 space-y-3">
              {/* Cabecera limpia con contador natural */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-sky-100/80 border border-sky-200/60 flex items-center justify-center text-[#0284c7] shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-800 leading-tight">
                      MATERIALES EMPLEADOS
                    </label>
                    <span className="block text-[11px] text-slate-500 font-medium truncate">
                      Opcional · catálogo o nuevo
                    </span>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                    materialesSeleccionados.length > 0
                      ? 'bg-sky-100 text-[#0369a1]'
                      : 'bg-slate-200/80 text-slate-500'
                  }`}
                >
                  {materialesSeleccionados.length === 0
                    ? '0 materiales'
                    : (() => {
                        const base =
                          materialesSeleccionados.length === 1
                            ? '1 material'
                            : `${materialesSeleccionados.length} materiales`;
                        return totalUnidadesMateriales > materialesSeleccionados.length
                          ? `${base} · ${totalUnidadesMateriales} u.`
                          : base;
                      })()}
                </span>
              </div>

              {/* Buscador único / entrada de material nuevo (placeholder corto para iOS 16px) */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  maxLength={150}
                  value={busquedaMaterial}
                  onChange={(e) => setBusquedaMaterial(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && textoNuevoMaterial) {
                      e.preventDefault();
                      handleAgregarPersonalizado();
                    }
                  }}
                  placeholder="Buscar o escribir material..."
                  className="w-full min-h-[44px] bg-white border border-slate-300 focus:border-[#0ea5e9] focus:ring-2 focus:ring-[#0ea5e9]/15 rounded-xl pl-10 pr-10 py-2 text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none transition-all"
                />
                {busquedaMaterial && (
                  <button
                    type="button"
                    onClick={() => setBusquedaMaterial('')}
                    aria-label="Limpiar búsqueda"
                    className="w-7 h-7 rounded-full text-slate-500 bg-slate-100 hover:bg-slate-200 flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Banner esmeralda para añadir y guardar en catálogo */}
              {textoNuevoMaterial && !coincideExactoCatalogo && (
                <button
                  type="button"
                  onClick={() => handleAgregarPersonalizado()}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border-[1.5px] border-dashed border-emerald-500 bg-emerald-50/90 hover:bg-emerald-100/80 text-emerald-900 flex items-center justify-between gap-2.5 text-left transition-all active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold truncate">
                      + &ldquo;{textoNuevoMaterial}&rdquo;
                    </p>
                    <p className="text-[10.5px] font-semibold text-emerald-700 truncate">
                      Se guardará en el catálogo para futuras órdenes
                    </p>
                  </div>
                  <span className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold shrink-0">
                    Añadir
                  </span>
                </button>
              )}

              {/* Chips rápidos del catálogo */}
              {cargandoCatalogo ? (
                <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-center gap-2 text-xs text-slate-400 font-medium">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-500" />
                  <span>Cargando catálogo...</span>
                </div>
              ) : catalogo.length > 0 ? (
                <div className="space-y-1.5">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Catálogo rápido (toca para +1)
                  </span>
                  {catalogoFiltrado.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {catalogoFiltrado.map((cat) => {
                        const seleccionado = materialesSeleccionados.find(
                          (m) => !m.esPersonalizado && m.materialId === cat.id
                        );
                        const nombreCorto = cat.nombre.replace(/\s*\([^)]*\)\s*$/, '');
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => handleQuickAddCatalogo(cat.id)}
                            className={`inline-flex items-center gap-1.5 max-w-full px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                              seleccionado
                                ? 'bg-sky-100/80 border-sky-300 text-[#0369a1]'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300 hover:text-[#0284c7]'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                            <span className="truncate max-w-[200px]">{nombreCorto}</span>
                            {seleccionado && (
                              <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#0284c7] text-white text-[10px] font-black inline-flex items-center justify-center">
                                {seleccionado.cantidad}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-slate-400 font-medium">
                      No está en catálogo — añádelo arriba y quedará guardado.
                    </p>
                  )}
                </div>
              ) : null}

              {/* Lista de materiales agregados al servicio */}
              <div className="border-t border-slate-200/80 pt-2.5 space-y-2">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Agregados al servicio
                </span>

                {materialesSeleccionados.length > 0 ? (
                  <div className="space-y-2">
                    {materialesSeleccionados.map((item, idx) => {
                      const catActual = !item.esPersonalizado
                        ? catalogo.find((c) => c.id === item.materialId)
                        : null;
                      const nombreMostrar = item.esPersonalizado
                        ? item.descripcion
                        : catActual?.nombre || `Material #${item.materialId}`;
                      const estaEditando = editandoIdx === idx && item.esPersonalizado;

                      return (
                        <div
                          key={
                            item.esPersonalizado
                              ? `custom-${idx}-${item.descripcion.toLowerCase()}`
                              : `cat-${item.materialId}`
                          }
                          className="p-2.5 pl-3 rounded-xl bg-white border border-slate-200/90"
                        >
                          {estaEditando ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={150}
                                value={textoEdicion}
                                onChange={(e) => setTextoEdicion(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleGuardarEdicion(idx);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    handleCancelarEdicion();
                                  }
                                }}
                                autoFocus
                                aria-label="Editar nombre del material"
                                className="flex-1 min-w-0 min-h-[38px] bg-slate-50 border border-sky-400 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                              />
                              <button
                                type="button"
                                onClick={() => handleGuardarEdicion(idx)}
                                title="Guardar cambio"
                                aria-label="Guardar cambio"
                                className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 active:scale-90 transition-all"
                              >
                                <Check className="w-4 h-4 stroke-[2.5]" />
                              </button>
                              <button
                                type="button"
                                onClick={handleCancelarEdicion}
                                title="Cancelar edición"
                                aria-label="Cancelar edición"
                                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 active:scale-90 transition-all"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <p
                                    onClick={
                                      item.esPersonalizado
                                        ? () => handleIniciarEdicion(idx)
                                        : undefined
                                    }
                                    className={`text-xs sm:text-sm font-bold text-slate-900 truncate ${
                                      item.esPersonalizado ? 'cursor-pointer hover:text-[#0284c7]' : ''
                                    }`}
                                  >
                                    {nombreMostrar}
                                  </p>
                                  {item.esPersonalizado && (
                                    <button
                                      type="button"
                                      onClick={() => handleIniciarEdicion(idx)}
                                      title="Editar nombre"
                                      aria-label="Editar nombre del material"
                                      className="p-1 rounded-md text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 transition-colors shrink-0"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                <span
                                  className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                                    item.esPersonalizado
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {item.esPersonalizado ? 'Nuevo · al catálogo' : 'Catálogo'}
                                </span>
                              </div>

                              <div className="inline-flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCambiarCantidad(idx, item.cantidad - 1)}
                                  title="Disminuir cantidad"
                                  aria-label="Disminuir cantidad"
                                  className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:text-[#0284c7] text-slate-700 flex items-center justify-center active:scale-90 transition-all"
                                >
                                  <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                                <span className="min-w-[20px] text-center text-xs sm:text-sm font-black text-slate-900 select-none">
                                  {item.cantidad}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCambiarCantidad(idx, item.cantidad + 1)}
                                  title="Aumentar cantidad"
                                  aria-label="Aumentar cantidad"
                                  className="w-7 h-7 rounded-lg bg-[#0ea5e9] hover:bg-[#0284c7] text-white flex items-center justify-center active:scale-90 transition-all"
                                >
                                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMaterial(idx)}
                                  title="Quitar material"
                                  aria-label="Quitar material"
                                  className="w-7 h-7 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center active:scale-90 transition-all"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11.5px] text-slate-400 text-center py-2 font-medium">
                    Sin materiales agregados todavía.
                  </p>
                )}
              </div>
            </div>

            {/* SUGERENCIAS */}
            <div className="border-t border-slate-100 pt-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                SUGERENCIAS
              </label>
              <textarea
                rows={2}
                value={sugerencias}
                onChange={(e) => setSugerencias(e.target.value)}
                placeholder="Describe las recomendaciones para garantizar el servicio..."
                className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] resize-none"
              />
            </div>
          </div>

          {/* Acciones de Atención: Asistido No Realizado y Completar Servicio */}
          <div className="pt-2">
            <button
              type="button"
              disabled={submitting || anulando}
              onClick={() => setModalAnulacionOpen(true)}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 px-4 rounded-xl w-full mb-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-75 disabled:cursor-not-allowed focus:outline-none"
            >
              ASISTIDO NO REALIZADO
            </button>

            <button
              type="submit"
              disabled={submitting || anulando}
              className="w-full min-h-[52px] py-4 px-4 bg-[#0ea5e9] hover:bg-[#0284c7] active:scale-[0.99] text-white font-extrabold text-base rounded-2xl shadow-lg shadow-sky-500/25 transition-all disabled:opacity-75 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus:outline-none"
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin text-white" />
                  <span>Procesando...</span>
                </>
              ) : (
                'Completar Servicio e Ir a Firma'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Modal: Registrar Servicio Asistido No Realizado */}
      {modalAnulacionOpen && (
        <div className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 border border-slate-100">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base leading-snug">
                  Registrar Servicio Asistido No Realizado
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Indica el motivo por el cual no se concretó el servicio:
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmarAsistidoNoRealizado} className="space-y-4">
              <div>
                <textarea
                  required
                  rows={4}
                  value={motivoAnulacion}
                  onChange={(e) => setMotivoAnulacion(e.target.value)}
                  placeholder="Describe la razón (ej. Cliente desistió, problema estructural fuera de alcance, etc.)"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white resize-none transition-all"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={anulando}
                  onClick={() => setModalAnulacionOpen(false)}
                  className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors disabled:opacity-50"
                >
                  Volver
                </button>
                <button
                  type="submit"
                  disabled={anulando || !motivoAnulacion.trim()}
                  className="flex-1 py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md shadow-amber-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {anulando ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Anulando...</span>
                    </>
                  ) : (
                    'Confirmar Anulación'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </TecnicoLayout>
  );
};

export const EnAtencionScreen = AtencionTecnica;

