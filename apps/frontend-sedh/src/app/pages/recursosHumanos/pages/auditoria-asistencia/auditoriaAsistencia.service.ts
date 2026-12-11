
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../../environments/environment';

export interface ResultadoComprobanteEmergencia {
  idpermisopersonal: number | string;
  correo: string;
  fecha: string;
  emergencia: boolean;
  estado_comprobante: string | null;
  referenciadocumento: string | null;
  fecha_limite_comprobante: string | null;
  fecha_entrega_comprobante: string | null;
  archivoExiste: boolean;
  estadoAuditoria: string;
}
export interface ResultadoAuditoria {
  mensaje: string;
  solicitadoPor: string;
  rol: number;
  resumen: {
    permisosPersonales: number;
    permisosOficiales: number;
    llegadasTardias: number;
    registrosAsistencia: number;
    justificaciones: number;
  };
  estructura: Record<string, string[]>;
  equivalencias: {
    totalEmpleadosReporte: number;
    totalEmpleadosAsistencia: number;
    totalCoincidenciasExactas: number;
    totalPendientes: number;
    totalAmbiguos: number;
    coincidencias: any[];
    pendientes: any[];
    ambiguos: any[];
  };
  cruceJustificaciones: {
    totalPermisosAnalizados: number;
    totalConJustificacion: number;
    totalSinJustificacion: number;
    totalNoVerificables: number;
    resultados: any[];
  };
  auditoriaAsistencia: {
    totalAusenciasReloj: number;
    totalInconsistencias: number;
    totalConRespaldo: number;
    totalRequierenRevision: number;
    totalNoVerificables: number;
    resultados: any[];
  };
     auditoriaTardias: {
    totalLlegadasAnalizadas: number;
    totalCoinciden: number;
    totalInconsistencias: number;
    totalNoVerificables: number;
    resultados: any[];
  };
  auditoriaEmergencias: {
    total: number;
    conComprobante: number;
    pendientes: number;
    vencidos: number;
    archivosNoEncontrados: number;
    resultados: ResultadoComprobanteEmergencia[];
  };

}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
  timestamp: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuditoriaAsistenciaService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  analizarArchivos(
    reporteConsolidado: File,
    asistencia: File,
    justificaciones: File,
  ): Observable<ResultadoAuditoria> {
    const formulario = new FormData();

    formulario.append('reporteConsolidado', reporteConsolidado);
    formulario.append('asistencia', asistencia);
    formulario.append('justificaciones', justificaciones);

    return this.http
      .post<ApiResponse<ResultadoAuditoria>>(
        `${this.base}/rrhh/auditoria-asistencia/analizar`,
        formulario,
      )
      .pipe(map((respuesta) => respuesta.data));
  }
}
