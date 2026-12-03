import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { EncabezadosPaginaComponent } from '../../../../components/encabezadosPagina/encabezadosPagina.component';
import {
  DepGroup,
  RegistroPermiso,
  ReportePermisosService,
} from './reportePermisos.service';

interface PdfConAutoTable {
  lastAutoTable?: {
    finalY: number;
  };
}

@Component({
  selector: 'app-reporte-permisos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    EncabezadosPaginaComponent,
  ],
  templateUrl: './reportePermisos.component.html',
  styleUrls: ['./reportePermisos.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportePermisosComponent implements OnInit {
  private readonly reporteService =
    inject(ReportePermisosService);

  dependencias = signal<DepGroup[]>([]);
  depSeleccionada = signal<DepGroup | null>(null);
  modalAbierto = signal(false);
  cargando = signal(false);
  error = signal<string | null>(null);
  buscado = signal(false);
  exportando = signal(false);

  mesBusqueda = new Date().getMonth() + 1;
  anioBusqueda = new Date().getFullYear();

  readonly anios: number[] = [2025, 2026];

  readonly nombresMeses: string[] = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];

  registrosSeleccionados = computed(
    () => this.depSeleccionada()?.registros ?? [],
  );

  hayDatos = computed(
    () => this.dependencias().length > 0,
  );

  ngOnInit(): void {
    this.buscarPorMes();
  }

  abrirModal(dependencia: DepGroup): void {
    this.depSeleccionada.set(dependencia);
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.depSeleccionada.set(null);
  }

  buscarPorMes(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.dependencias.set([]);
    this.buscado.set(false);

    this.reporteService
      .getReportePorMes(
        Number(this.mesBusqueda),
        Number(this.anioBusqueda),
        1,
      )
      .subscribe({
        next: (grupos) => {
          this.dependencias.set(grupos);
          this.cargando.set(false);
          this.buscado.set(true);
        },
        error: (error) => {
          console.error(
            'Error al obtener reporte:',
            error,
          );

          console.error(
            'Respuesta del backend:',
            error?.error,
          );

          const detalles = error?.error?.error?.details;

          let mensaje =
            error?.error?.error?.message ??
            error?.error?.message ??
            'No fue posible obtener el reporte. Intente de nuevo más tarde.';

          if (
            Array.isArray(detalles) &&
            detalles.length > 0
          ) {
            mensaje = detalles.join(', ');
          }

          this.error.set(mensaje);
          this.cargando.set(false);
          this.buscado.set(true);
        },
      });
  }


async exportarExcel(): Promise<void> {
  if (!this.hayDatos()) {
    return;
  }

  this.exportando.set(true);

  try {
    const { utils, writeFile } = await import('xlsx');

    const registros = this.dependencias().flatMap(
      (dependencia) => dependencia.registros
    );

    const personales = registros.filter((r) =>
      r.tipo?.toLowerCase().includes('personal')
    );

    const oficiales = registros.filter((r) =>
      r.tipo?.toLowerCase().includes('oficial')
    );

 const encabezados = [
  'Dependencia',
  'Empleado',
  'Fecha',
  'Tipo de permiso',
  'Horas solicitadas',
  'Hora salida',
  'Hora retorno',
  'Tiempo utilizado',
  'Tiempo pendiente',
  'Estado de retorno',
  'Motivo',
  'Fecha de registro',
  'Observaciones',
  'Horas disponibles',
];

    const filas: any[][] = [];

    // PERMISOS PERSONALES
   // PERMISOS PERSONALES
filas.push(['PERMISOS PERSONALES']);
filas.push(encabezados);

for (const registro of personales) {
  filas.push([
    registro.dependencia ?? '',
    registro.empleado ?? '',
    this.formatearFecha(registro.fecha),
    registro.tipo ?? '',
    registro.horasSolicitadas ?? 'Sin registro',
    registro.horaSalida ?? 'Sin registro',
    registro.horaRetorno ?? 'Sin registro',
    registro.tiempoUtilizado ?? 'Sin registro',
    registro.tiempoPendiente ?? 'Sin registro',
    registro.estadoRetorno ?? 'Sin registro',
    registro.motivo ?? '',
    registro.fechaRegistro
      ? this.formatearFecha(registro.fechaRegistro)
      : '',
    registro.observacion ?? '',
    registro.horasDisponibles ?? '',
  ]);
}

    // Separación entre secciones
    filas.push([]);
    filas.push([]);

    // PERMISOS OFICIALES
   // PERMISOS OFICIALES
filas.push(['PERMISOS OFICIALES']);
filas.push(encabezados);

for (const registro of oficiales) {
  filas.push([
    registro.dependencia ?? '',
    registro.empleado ?? '',
    this.formatearFecha(registro.fecha),
    registro.tipo ?? '',
    'No aplica',
    registro.horaSalida ?? 'Sin registro',
    registro.horaRetorno ?? 'Sin registro',
    'No aplica',
    'No aplica',
    registro.estadoRetorno ?? 'Sin registro',
    registro.motivo ?? '',
    registro.fechaRegistro
      ? this.formatearFecha(registro.fechaRegistro)
      : '',
    registro.observacion ?? '',
    registro.horasDisponibles ?? '',
  ]);
}

    const hoja = utils.aoa_to_sheet(filas);
hoja['!cols'] = [
  { wch: 35 },
  { wch: 30 },
  { wch: 14 },
  { wch: 22 },
  { wch: 18 },
  { wch: 14 },
  { wch: 18 },
  { wch: 18 },
  { wch: 18 },
  { wch: 20 },
  { wch: 35 },
  { wch: 18 },
  { wch: 40 },
  { wch: 20 },
];

const filaOficiales = personales.length + 4;

hoja['!merges'] = [
  {
    s: { r: 0, c: 0 },
    e: { r: 0, c: 13 },
  },
  {
    s: { r: filaOficiales, c: 0 },
    e: { r: filaOficiales, c: 13 },
  },
];

    const libro = utils.book_new();

    utils.book_append_sheet(libro, hoja, 'Permisos');

    const nombreArchivo =
      `reporte-permisos-${this.mesBusqueda}-${this.anioBusqueda}.xlsx`;

    writeFile(libro, nombreArchivo);

  } catch (error) {
    console.error('Error al exportar Excel:', error);

    this.error.set(
      'No fue posible generar el archivo de Excel.'
    );
  } finally {
    this.exportando.set(false);
  }
}


  async exportarPDF(): Promise<void> {
    if (!this.hayDatos()) {
      return;
    }

    this.exportando.set(true);

    try {
      const { default: jsPDF } =
        await import('jspdf');

      const { default: autoTable } =
        await import('jspdf-autotable');

      const documento = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      const mesTitulo =
        this.nombresMeses[this.mesBusqueda - 1];

      documento.setFontSize(14);
      documento.setFont('helvetica', 'bold');
      documento.setTextColor(38, 77, 160);

      documento.text(
        `Reporte de permisos — ${mesTitulo} ${this.anioBusqueda}`,
        14,
        18,
      );

      documento.setFontSize(9);
      documento.setFont('helvetica', 'normal');
      documento.setTextColor(120, 120, 120);

      documento.text(
        `Generado el ${this.formatearFecha(
          new Date().toISOString().split('T')[0],
        )}`,
        14,
        24,
      );

      let currentY = 30;

      for (const dependencia of this.dependencias()) {
        const porEmpleado = new Map<
          string,
          RegistroPermiso[]
        >();

        for (const registro of dependencia.registros) {
          const registrosEmpleado =
            porEmpleado.get(registro.empleado);

          if (registrosEmpleado) {
            registrosEmpleado.push(registro);
          } else {
            porEmpleado.set(
              registro.empleado,
              [registro],
            );
          }
        }

        const body: string[][] = [];

        for (const [empleado, registros] of porEmpleado) {
          registros.forEach((registro, indice) => {
           body.push([
            indice === 0 ? empleado : '',
            this.formatearFecha(registro.fecha),
            registro.tipo,
            registro.tipo?.toLowerCase().includes('personal')
              ? registro.horasSolicitadas ?? 'Sin registro'
              : 'No aplica',
            registro.horaSalida ?? 'Sin registro',
            registro.horaRetorno ?? 'Sin registro',
            registro.tipo?.toLowerCase().includes('personal')
              ? registro.tiempoUtilizado ?? 'Sin registro'
              : 'No aplica',
            registro.tipo?.toLowerCase().includes('personal')
              ? registro.tiempoPendiente ?? 'Sin registro'
              : 'No aplica',
            registro.estadoRetorno ?? 'Sin registro',
            registro.horasDisponibles ?? '',
          ]);
          });
        }

        autoTable(documento, {
          startY: currentY,
          head: [
            [
              {
                content: dependencia.dependencia,
                colSpan: 10,
                styles: {
                  fillColor: [38, 77, 160],
                  textColor: [255, 255, 255],
                  fontStyle: 'bold',
                  fontSize: 10,
                },
              },
            ],
            [
          'Empleado',
          'Fecha',
          'Tipo de permiso',
          'Horas solicitadas',
          'Hora salida',
          'Hora retorno',
          'Tiempo utilizado',
          'Tiempo pendiente',
          'Estado de retorno',
          'Horas disponibles',
        ],
                  ],
          body,
          theme: 'striped',
          headStyles: {
            fillColor: [230, 235, 245],
            textColor: [38, 77, 160],
            fontStyle: 'bold',
            fontSize: 8,
          },
          bodyStyles: {
            fontSize: 8,
            textColor: [50, 50, 50],
          },
          alternateRowStyles: {
            fillColor: [247, 249, 252],
          },
       columnStyles: {
        0: { cellWidth: 34 },
        1: { cellWidth: 19 },
        2: { cellWidth: 34 },
        3: { cellWidth: 23 },
        4: { cellWidth: 19 },
        5: { cellWidth: 19 },
        6: { cellWidth: 19 },
        7: { cellWidth: 19 },
        8: { cellWidth: 22 },
        9: { cellWidth: 20 },
      },
          margin: {
            left: 14,
            right: 14,
          },
          didParseCell: (data) => {
            if (
              data.section === 'head' &&
              data.row.index === 0
            ) {
              data.cell.styles.fillColor = [
                38,
                77,
                160,
              ];

              data.cell.styles.textColor = [
                255,
                255,
                255,
              ];
            }
          },
        });

        const pdfConTabla =
          documento as typeof documento &
            PdfConAutoTable;

        currentY =
          (pdfConTabla.lastAutoTable?.finalY ??
            currentY) + 8;
      }

      const nombreArchivo =
        `reporte-permisos-${this.mesBusqueda}-${this.anioBusqueda}.pdf`;

      documento.save(nombreArchivo);
    } catch (error) {
      console.error(
        'Error al exportar PDF:',
        error,
      );

      this.error.set(
        'No fue posible generar el archivo PDF.',
      );
    } finally {
      this.exportando.set(false);
    }
  }

  private formatearFecha(fecha: string): string {
    if (!fecha) {
      return '';
    }

    const partes = fecha.split('-');

    if (partes.length !== 3) {
      return fecha;
    }
    const [anio, mes, dia] = partes;
    return `${dia}/${mes}/${anio}`;
  }

}
