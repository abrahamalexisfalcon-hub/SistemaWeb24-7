import api from './client';
import type {
  OrdenDetalleAdmin,
  CrearOrdenRequest,
  ActualizarIdentificadoresRequest,
  ActualizarSugerenciasRequest,
  ReaperturarOrdenRequest,
  Afiliado,
  CrearAfiliadoRequest,
  ActualizarAfiliadoRequest,
  TecnicoResumen,
  CrearTecnicoRequest,
  ActualizarTecnicoRequest,
  MaterialCatalogo,
  EstadoOrden,
  Especialidad,
  Cuenta,
  CambiarPasswordAdminRequest,
} from '../types';

export const adminApi = {
  // Órdenes
  getOrdenes: async (estado?: EstadoOrden): Promise<OrdenDetalleAdmin[]> => {
    const params = estado ? { estado } : undefined;
    const response = await api.get<OrdenDetalleAdmin[]>('/admin/ordenes', { params });
    return response.data;
  },

  getOrdenDetalle: async (id: number): Promise<OrdenDetalleAdmin> => {
    const response = await api.get<OrdenDetalleAdmin>(`/admin/ordenes/${id}`);
    return response.data;
  },

  crearOrden: async (data: CrearOrdenRequest): Promise<OrdenDetalleAdmin> => {
    const response = await api.post<OrdenDetalleAdmin>('/admin/ordenes', data);
    return response.data;
  },

  cancelarOrden: async (id: number, motivoCancelacion: string): Promise<OrdenDetalleAdmin> => {
    const response = await api.patch<OrdenDetalleAdmin>(`/admin/ordenes/${id}/cancelar`, {
      motivoCancelacion,
      motivo: motivoCancelacion,
    });
    return response.data;
  },

  actualizarObservacionCancelacion: async (id: number, observacion: string): Promise<OrdenDetalleAdmin> => {
    const response = await api.put<OrdenDetalleAdmin>(`/ordenes/${id}/observacion-cancelacion`, {
      observacion,
      motivo: observacion,
      motivoCancelacion: observacion,
    });
    return response.data;
  },

  reaperturarOrden: async (id: number, data: ReaperturarOrdenRequest): Promise<OrdenDetalleAdmin> => {
    const response = await api.patch<OrdenDetalleAdmin>(`/ordenes/${id}/reaperturar`, data);
    return response.data;
  },

  actualizarIdentificadores: async (
    id: number,
    data: ActualizarIdentificadoresRequest
  ): Promise<OrdenDetalleAdmin> => {
    const response = await api.patch<OrdenDetalleAdmin>(`/admin/ordenes/${id}/identificadores`, data);
    return response.data;
  },

  actualizarSugerencias: async (
    id: number,
    data: ActualizarSugerenciasRequest
  ): Promise<OrdenDetalleAdmin> => {
    const response = await api.patch<OrdenDetalleAdmin>(`/admin/ordenes/${id}/sugerencias`, data);
    return response.data;
  },

  // Afiliados
  getAfiliados: async (): Promise<Afiliado[]> => {
    const response = await api.get<Afiliado[]>('/admin/afiliados');
    return response.data;
  },

  getAfiliadoDetalle: async (id: number): Promise<Afiliado> => {
    const response = await api.get<Afiliado>(`/admin/afiliados/${id}`);
    return response.data;
  },

  crearAfiliado: async (data: CrearAfiliadoRequest): Promise<Afiliado> => {
    const response = await api.post<Afiliado>('/admin/afiliados', data);
    return response.data;
  },

  actualizarAfiliado: async (id: number, data: ActualizarAfiliadoRequest): Promise<Afiliado> => {
    const response = await api.put<Afiliado>(`/clientes/${id}`, data);
    return response.data;
  },

  eliminarAfiliado: async (id: number): Promise<void> => {
    await api.delete(`/clientes/${id}`);
  },

  // Técnicos
  getTecnicos: async (soloActivos?: boolean): Promise<TecnicoResumen[]> => {
    const params = soloActivos !== undefined ? { soloActivos } : undefined;
    const response = await api.get<TecnicoResumen[]>('/admin/tecnicos', { params });
    return response.data;
  },

  crearTecnico: async (data: CrearTecnicoRequest): Promise<TecnicoResumen> => {
    const response = await api.post<TecnicoResumen>('/admin/tecnicos', data);
    return response.data;
  },

  actualizarEstadoTecnico: async (id: number, activo: boolean): Promise<TecnicoResumen> => {
    const response = await api.patch<TecnicoResumen>(`/admin/tecnicos/${id}/estado`, { activo });
    return response.data;
  },

  actualizarTecnico: async (id: number, data: ActualizarTecnicoRequest): Promise<TecnicoResumen> => {
    const response = await api.put<TecnicoResumen>(`/admin/tecnicos/${id}`, data);
    return response.data;
  },

  // Catálogo administrativo
  getCatalogo: async (): Promise<MaterialCatalogo[]> => {
    const response = await api.get<MaterialCatalogo[]>('/admin/catalogo/materiales');
    return response.data;
  },

  crearMaterial: async (data: { nombre: string; descripcion?: string; activo?: boolean }): Promise<MaterialCatalogo> => {
    const response = await api.post<MaterialCatalogo>('/admin/catalogo/materiales', data);
    return response.data;
  },

  toggleMaterial: async (id: number): Promise<MaterialCatalogo> => {
    const response = await api.patch<MaterialCatalogo>(`/admin/catalogo/materiales/${id}/toggle`, {});
    return response.data;
  },

  // Especialidades
  getEspecialidades: async (todas = false): Promise<Especialidad[]> => {
    const params = todas ? { todas: true } : undefined;
    const response = await api.get<Especialidad[]>('/especialidades', { params });
    return response.data;
  },

  crearEspecialidad: async (nombre: string): Promise<Especialidad> => {
    const response = await api.post<Especialidad>('/admin/especialidades', { nombre });
    return response.data;
  },

  actualizarEspecialidad: async (id: number, nombre: string): Promise<Especialidad> => {
    const response = await api.put<Especialidad>(`/admin/especialidades/${id}`, { nombre });
    return response.data;
  },

  toggleEspecialidad: async (id: number): Promise<Especialidad> => {
    const response = await api.patch<Especialidad>(`/admin/especialidades/${id}/toggle`, {});
    return response.data;
  },

  eliminarEspecialidad: async (id: number): Promise<{ mensaje: string }> => {
    const response = await api.delete<{ mensaje: string }>(`/admin/especialidades/${id}`);
    return response.data;
  },

  // Cuentas / Aseguradoras
  getCuentas: async (todas = false): Promise<Cuenta[]> => {
    const params = todas ? { todas: true } : undefined;
    const response = await api.get<Cuenta[]>('/cuentas', { params });
    return response.data;
  },

  crearCuenta: async (nombre: string): Promise<Cuenta> => {
    const response = await api.post<Cuenta>('/admin/cuentas', { nombre });
    return response.data;
  },

  actualizarCuenta: async (id: number, nombre: string, activo?: boolean): Promise<Cuenta> => {
    const response = await api.put<Cuenta>(`/admin/cuentas/${id}`, { nombre, activo });
    return response.data;
  },

  toggleCuenta: async (id: number): Promise<Cuenta> => {
    const response = await api.patch<Cuenta>(`/admin/cuentas/${id}/toggle`, {});
    return response.data;
  },

  eliminarCuenta: async (id: number): Promise<{ mensaje: string }> => {
    const response = await api.delete<{ mensaje: string }>(`/admin/cuentas/${id}`);
    return response.data;
  },

  // Perfil Administrador
  cambiarPasswordAdmin: async (data: CambiarPasswordAdminRequest): Promise<{ mensaje: string }> => {
    const response = await api.patch<{ mensaje: string }>('/admin/perfil/password', data);
    return response.data;
  },
};
