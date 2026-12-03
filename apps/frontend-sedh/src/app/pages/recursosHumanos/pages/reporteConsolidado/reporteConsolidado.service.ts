
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../../environments/environment';

export interface PermisoPersonalConsolidado {
  idPermiso: string;
  emailInstitucional: string;
  fecha: string;
  horas: string | null;
  horasDisponibles: string | null;
  motivo: string | null;
  emergencia: boolean;
  horaSalida: string | null;
  horaRegreso: string | null;
  observacion: string | null;
  referenciaDocumento: string | null;
  estado: string;
  empleado: string;
  dependencia: string;
  fechaRegistro: string | null;
  registradoPor: string | null;
  registroManual: boolean;
}

export interface PermisoOficialConsolidado {
  idPermiso: string;
  emailInstitucional: string;
  fechasolicitud: string;
  fechaInicio: string | null;
  fechaFinal: string | null;
  diasLaborables: number | null;
  horasDisponibles: string | null;
  horaSalida: string | null;
  horaRegreso: string | null;
  motivo: string | null;
  observacion: string | null;
  referenciaDocumento: string | null;
  estado: string;
  empleado: string;
  dependencia: string;
  fechaRegistro: string | null;
  registradoPor: string | null;
  registroManual: boolean;
}

export interface LlegadaTardiaConsolidada {
  idJustificacion: string;
  emailInstitucional: string;
  fechaLlegada: string;
  horaEntradaEstablecida: string | null;
  horaLlegadaReal: string | null;
  minutosRetraso: number;
  motivo: string | null;
  empleado: string;
  dependencia: string;
  estado: string;
}

export interface ReporteConsolidadoData {
  status: string;
  data: {
    permisosPersonales: PermisoPersonalConsolidado[];
    permisosOficiales: PermisoOficialConsolidado[];
    llegadasTardias: LlegadaTardiaConsolidada[];
  };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
  timestamp: string;
  path?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ReporteConsolidadoService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  getReporteConsolidado(
    mes: number,
    anio: number,
  ): Observable<ReporteConsolidadoData['data']> {
    const params = new HttpParams()
      .set('mes', Number(mes))
      .set('anio', Number(anio));

    return this.http
      .get<ApiResponse<ReporteConsolidadoData>>(
        `${this.base}/rrhh/reportes-permisos/consolidado`,
        { params },
      )
      .pipe(
        map((respuesta) => respuesta.data.data),
      );
  }
}
