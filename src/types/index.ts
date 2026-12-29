export type RolUsuario = 'ADMINISTRADOR' | 'TECNICO';

export type EstadoOrden = 'PENDIENTE' | 'EN_DOMICILIO' | 'FINALIZADA' | 'CANCELADA';

export interface Usuario {
  usuarioId: number;
  nombreCompleto: string;
  correo: string;
  rol: RolUsuario;
  disponible?: boolean;
  firmaUrl?: string | null;
  firmaDigitalUrl?: string | null;
}

export interface AuthResponse {
  token: string;
  usuarioId: number;
  nombreCompleto: string;
  correo: string;
  rol: RolUsuario;
  disponible?: boolean;
  firmaUrl?: string | null;
  firmaDigitalUrl?: string | null;
  expiresIn?: number;
}

export interface PerfilTecnico {
  id: number;
  nombreCompleto: string;
  correo: string;
  telefono: string;
  rol: RolUsuario;
  disponible: boolean;
  ordenesCompletadasHoy?: number;
  calificacionPromedio?: number;
  firmaUrl?: string | null;
  firmaDigitalUrl?: string | null;
}

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface MaterialCatalogo {
  id: number;
  nombre: string;
  descripcion?: string;
  activo?: boolean;
}

export interface MaterialConsumido {
  materialId?: number | null;
  descripcion?: string | null;
  cantidad: number;
}

export interface MaterialDetalleAdmin {
  id: number;
  materialNombre: string;
  esPersonalizado: boolean;
  descripcionPersonalizada?: string;
  cantidad: number;
  precioUnitario?: number;
  subtotal?: number;
}

export interface CierreHojaServicioRequest {
  evaluacionAveria: string;
  detalleSolucion: string;
  sugerencias?: string;
  calificacion?: number;
  calificacionAfiliado?: number;
  /** DNI del afiliado capturado opcionalmente en campo */
  dniAfiliado?: string;
  fotoInicialUrl?: string;
  fotoAntesUrl?: string;
  fotoFinalUrl?: string;
  fotoDespuesUrl?: string;
  firmaDigitalUrl?: string;
  firmaAfiliadoUrl?: string;
  firmaTecnicoUrl?: string;
  tecnicoFirmaUrl?: string;
  materiales: MaterialConsumido[];
}

export interface OrdenResumenTecnico {
  id: number;
  codigoOrden: string;
  numeroCaso?: string;
  numeroOt?: string;
  fechaPactada?: string;
  cuentaId?: number;
  cuentaNombre?: string;
  tipoServicio: string;
  estado: EstadoOrden;
  nombreAfiliado: string;
  direccion: string;
  referencia?: string;
  distrito: string;
  dniAfiliado?: string;
  codigoCuenta?: string;
  fechaProgramada?: string;
  fechaCreacion?: string;
  fechaAsignacion?: string;
  fechaLlegada?: string;
  horaLlegada?: string;
  fechaFinalizacion?: string;
  tecnicoNombre?: string;
  tecnicoFirmaUrl?: string | null;
  firmaDigitalUrl?: string | null;
  firmaAfiliadoUrl?: string | null;
  evaluacionAveria?: string | null;
  detalleSolucion?: string | null;
  sugerencias?: string | null;
  calificacion?: number | null;
  fotoInicialUrl?: string | null;
  fotoFinalUrl?: string | null;
  fotosEvidencia?: string[];
  hojaServicioId?: number | null;
  materiales?: MaterialConsumido[];
  hojaServicio?: Partial<HojaServicioDetalleAdmin> | null;
  motivoCancelacion?: string | null;
  fechaCancelacion?: string | null;
  // Notar: teléfono NUNCA se incluye para técnicos por regla de negocio
}

export interface CierreHojaServicioResponse {
  mensaje?: string;
  hojaServicioId?: number;
  ordenId?: number;
  estado?: EstadoOrden;
  fechaLlegada?: string;
  fechaFinalizacion?: string;
  firmaDigitalUrl?: string;
  firmaAfiliadoUrl?: string;
  firmaClienteUrl?: string;
  fotoInicialUrl?: string;
  fotoFinalUrl?: string;
  fotosEvidencia?: string[];
  evaluacionAveria?: string;
  detalleSolucion?: string;
  sugerencias?: string;
  calificacion?: number;
  materiales?: MaterialConsumido[];
}

export interface HojaServicioDetalleAdmin {
  id: number;
  evaluacionAveria: string;
  detalleSolucion: string;
  sugerencias?: string;
  calificacion?: number;
  calificacionAfiliado?: number;
  fotoAntesUrl?: string;
  fotoDespuesUrl?: string;
  fotoInicialUrl?: string;
  fotoFinalUrl?: string;
  fotosEvidencia?: string[];
  firmaDigitalUrl?: string;
  firmaAfiliadoUrl?: string;
  firmaTecnico?: string;
  firmaTecnicoUrl?: string;
  firma_tecnico?: string;
  costoManoObra?: number;
  costoMateriales?: number;
  costoTotal?: number;
  materiales: MaterialDetalleAdmin[];
}

export interface OrdenDetalleAdmin {
  id: number;
  codigoOrden: string;
  numeroCaso?: string;
  numeroOt?: string;
  fechaPactada?: string;
  cuentaId?: number;
  cuentaNombre?: string;
  cuenta?: Cuenta;
  tipoServicio: string;
  estado: EstadoOrden;
  fechaAsignacion: string;
  fechaLlegada?: string;
  fechaFinalizacion?: string;
  fechaCreacion?: string;
  fechaProgramada?: string;
  afiliadoId: number;
  dniAfiliado?: string;
  afiliadoNombre?: string;
  nombreAfiliado?: string;
  afiliadoTelefono?: string;
  telefonoAfiliado?: string;
  afiliadoDireccion?: string;
  direccionAfiliado?: string;
  direccion?: string;
  afiliadoDistrito?: string;
  distritoAfiliado?: string;
  distrito?: string;
  cliente?: {
    id?: number;
    nombre?: string;
    direccion?: string;
    referencia?: string;
    distrito?: string;
    telefono?: string;
  };
  tecnicoId?: number;
  tecnicoNombre?: string;
  nombreTecnico?: string;
  tecnicoFirmaUrl?: string;
  firmaTecnico?: string;
  firmaTecnicoUrl?: string;
  tecnicoFirma?: string;
  tecnico?: {
    id?: number;
    nombre?: string;
    nombreCompleto?: string;
    email?: string;
    telefono?: string;
    firmaUrl?: string;
    firmaDigitalUrl?: string;
    firmaDigital?: string;
    firmaTecnico?: string;
  };
  hojaServicio?: HojaServicioDetalleAdmin;
  fotoInicialUrl?: string;
  fotoFinalUrl?: string;
  fotosEvidencia?: string[];
  motivoCancelacion?: string;
  fechaCancelacion?: string;
}

export interface CancelarOrdenRequest {
  motivoCancelacion: string;
  motivo?: string;
}

export interface ReaperturarOrdenRequest {
  nuevaFechaPactada: string;
  tecnicoId: number;
  observacion?: string;
}

export interface Cuenta {
  id: number;
  nombre: string;
  activo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AfiliadoDireccion {
  id?: number;
  etiqueta?: string;
  direccion: string;
  distrito: string;
  referencia?: string;
  esPrincipal?: boolean;
}

export interface CrearOrdenRequest {
  tipoServicio: string;
  afiliadoId: number;
  tecnicoId: number;
  cuentaId: number;
  numeroCaso: string;
  numeroOt?: string;
  fechaPactada: string;
  direccionId?: number;
  direccionServicio?: string;
  distritoServicio?: string;
  referenciaServicio?: string;
  etiquetaDireccion?: string;
}

export interface ActualizarIdentificadoresRequest {
  numeroCaso: string;
  numeroOt?: string;
}

export interface ActualizarSugerenciasRequest {
  sugerencias: string;
}

export interface Afiliado {
  id: number;
  nombreCompleto: string;
  nombre?: string;
  dni?: string;
  telefono?: string;
  direccion: string;
  referencia?: string;
  distrito: string;
  numeroCuenta?: string;
  activo?: boolean;
  direcciones?: AfiliadoDireccion[];
}

export interface CrearAfiliadoRequest {
  nombreCompleto: string;
  dni?: string;
  telefono?: string;
  direccion: string;
  referencia?: string;
  distrito: string;
  numeroCuenta?: string;
  direcciones?: AfiliadoDireccion[];
}

export interface ActualizarAfiliadoRequest {
  nombreCompleto: string;
  dni?: string;
  telefono?: string;
  direccion: string;
  referencia?: string;
  distrito?: string;
  direcciones?: AfiliadoDireccion[];
}

export interface TecnicoResumen {
  id: number;
  nombreCompleto: string;
  correo: string;
  telefono: string;
  especialidad?: string;
  especialidades?: string[];
  especialidadIds?: number[];
  activo: boolean;
  disponible?: boolean;
}

export interface CrearTecnicoRequest {
  nombreCompleto: string;
  correo: string;
  password: string;
  telefono: string;
  especialidad: string;
  especialidades?: string[];
  especialidadIds?: number[];
}

export interface ActualizarTecnicoRequest {
  nombreCompleto?: string;
  correo?: string;
  telefono?: string;
  especialidad?: string;
  especialidades?: string[];
  especialidadIds?: number[];
  password?: string;
}

export interface ActualizarEstadoTecnicoRequest {
  activo: boolean;
}

export interface Especialidad {
  id: number;
  nombre: string;
  activo?: boolean;
}

export interface CrearEspecialidadRequest {
  nombre: string;
}

export interface Material {
  id: number;
  nombre: string;
  unidad: string;
  activo?: boolean;
  especialidadId: number;
  especialidadNombre?: string;
}

export interface CrearMaterialRequest {
  nombre: string;
  unidad: string;
  especialidadId: number;
}

export interface ActualizarMaterialRequest {
  nombre: string;
  unidad: string;
  especialidadId: number;
  activo?: boolean;
}

export interface CambiarPasswordAdminRequest {
  passwordActual: string;
  nuevaPassword: string;
  confirmarPassword?: string;
}

