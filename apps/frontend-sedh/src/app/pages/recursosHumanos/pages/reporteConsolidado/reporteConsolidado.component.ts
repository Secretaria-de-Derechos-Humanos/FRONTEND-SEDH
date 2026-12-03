
import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReporteConsolidadoService } from './reporteConsolidado.service';

@Component({
  selector: 'app-reporte-consolidado',
  standalone: true,
  imports: [CommonModule, FormsModule],
templateUrl: './reporteConsolidado.component.html',
styleUrl: './reporteConsolidado.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteConsolidadoComponent {
  private readonly reporteService = inject(ReporteConsolidadoService);

  readonly cargando = signal(false);
  readonly error = signal('');
  readonly consultado = signal(false);

  readonly permisosPersonales = signal<any[]>([]);
  readonly permisosOficiales = signal<any[]>([]);
  readonly llegadasTardias = signal<any[]>([]);

  mes = new Date().getMonth() + 1;
  anio = new Date().getFullYear();

  readonly meses = [
    { valor: 1, nombre: 'Enero' },
    { valor: 2, nombre: 'Febrero' },
    { valor: 3, nombre: 'Marzo' },
    { valor: 4, nombre: 'Abril' },
    { valor: 5, nombre: 'Mayo' },
    { valor: 6, nombre: 'Junio' },
    { valor: 7, nombre: 'Julio' },
    { valor: 8, nombre: 'Agosto' },
    { valor: 9, nombre: 'Septiembre' },
    { valor: 10, nombre: 'Octubre' },
    { valor: 11, nombre: 'Noviembre' },
    { valor: 12, nombre: 'Diciembre' },
  ];

  readonly anios = Array.from(
    { length: 5 },
    (_, i) => new Date().getFullYear() - 2 + i,
  );

  consultar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.consultado.set(false);

    this.reporteService
      .getReporteConsolidado(this.mes, this.anio)
      .subscribe({
        next: (respuesta) => {
          this.permisosPersonales.set(respuesta.permisosPersonales ?? []);
          this.permisosOficiales.set(respuesta.permisosOficiales ?? []);
          this.llegadasTardias.set(respuesta.llegadasTardias ?? []);

          this.consultado.set(true);
          this.cargando.set(false);
        },
        error: (err) => {
          console.error('Error al consultar el reporte consolidado:', err);
          this.error.set(
            err?.error?.message ||
            'No fue posible consultar los reportes consolidados.',
          );
          this.cargando.set(false);
        },
      });
  }

  async exportarExcel(): Promise<void> {
    if (!this.consultado()) return;

    const { utils, writeFile } = await import('xlsx');
    const libro = utils.book_new();

    const sinRegistros = [
      ['Sin registros para el período seleccionado'],
    ];

    const personales = this.permisosPersonales();
    const oficiales = this.permisosOficiales();
    const tardias = this.llegadasTardias();

    const hojaPersonales = utils.aoa_to_sheet(
      personales.length
        ? [
            [
              'Dependencia',
              'Empleado',
              'Correo',
              'Fecha',
              'Horas',
              'Hora salida',
              'Hora regreso',
              'Retorno',
              'Emergencia',
              'Estado',
              'Motivo',
              'Observación',
              'Fecha registro',
              'Registrado por',
              'Registro manual',
            ],
            ...personales.map((p) => [
              p.dependencia,
              p.empleado,
              p.emailInstitucional,
              p.fecha,
             p.horas,
              p.horaSalida,
              p.horaRegreso,
              p.estadoRetorno === 'NO_RETORNO'
                ? 'No retornó'
                : p.horaRegreso
                  ? 'Retornó'
                  : '',
              p.emergencia ? 'Sí' : 'No',
              p.estado,
              p.motivo,
              p.observacion,
              p.fechaRegistro,
              p.registradoPor,
              p.registroManual ? 'Sí' : 'No',
            ]),
          ]
        : [['Dependencia', 'Empleado', 'Correo', 'Fecha', 'Horas',
            'Hora salida', 'Hora regreso', 'Emergencia', 'Estado',
            'Motivo', 'Observación', 'Fecha registro', 'Registrado por',
            'Registro manual'], ...sinRegistros],
    );

    const hojaOficiales = utils.aoa_to_sheet(
      oficiales.length
        ? [
            [
              'Dependencia',
              'Empleado',
              'Correo',
              'Fecha solicitud',
              'Fecha inicio',
              'Fecha final',
              'Días laborables',
              'Hora salida',
              'Hora regreso',
              'Estado',
              'Motivo',
              'Observación',
              'Fecha registro',
              'Registrado por',
              'Registro manual',
            ],
            ...oficiales.map((p) => [
              p.dependencia,
              p.empleado,
              p.emailInstitucional,
              p.fechasolicitud,
              p.fechaInicio,
              p.fechaFinal,
              p.diasLaborables,
              p.horaSalida,
              p.horaRegreso,
              p.estado,
              p.motivo,
              p.observacion,
              p.fechaRegistro,
              p.registradoPor,
              p.registroManual ? 'Sí' : 'No',
            ]),
          ]
        : [['Dependencia', 'Empleado', 'Correo', 'Fecha solicitud',
            'Fecha inicio', 'Fecha final', 'Días laborables',
            'Hora salida', 'Hora regreso', 'Estado', 'Motivo',
            'Observación', 'Fecha registro', 'Registrado por',
            'Registro manual'], ...sinRegistros],
    );

    const hojaTardias = utils.aoa_to_sheet(
      tardias.length
        ? [
            [
              'ID justificación',
              'Correo institucional',
              'Fecha llegada',
              'Hora entrada establecida',
              'Hora llegada real',
              'Minutos de retraso',
              'Motivo',
            ],
            ...tardias.map((p) => [
              p.idJustificacion,
              p.emailInstitucional,
              p.fechaLlegada,
              p.horaEntradaEstablecida,
              p.horaLlegadaReal,
              p.minutosRetraso,
              p.motivo,
            ]),
          ]
        : [
            [
              'ID justificación',
              'Correo institucional',
              'Fecha llegada',
              'Hora entrada establecida',
              'Hora llegada real',
              'Minutos de retraso',
              'Motivo',
            ],
            ...sinRegistros,
          ],
    );

    utils.book_append_sheet(libro, hojaPersonales, 'Permisos personales');
    utils.book_append_sheet(libro, hojaOficiales, 'Permisos oficiales');
    utils.book_append_sheet(libro, hojaTardias, 'Llegadas tardías');

    const nombreMes = this.meses.find(
      (m) => m.valor === this.mes,
    )?.nombre ?? 'Mes';

    writeFile(
      libro,
      `Reportes_Consolidados_${nombreMes}_${this.anio}.xlsx`,
    );
  }
}
