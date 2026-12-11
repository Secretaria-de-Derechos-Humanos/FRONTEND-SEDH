
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import {
  AuditoriaAsistenciaService,
  ResultadoAuditoria,
} from './auditoriaAsistencia.service';

type TipoArchivo =
  | 'reporteConsolidado'
  | 'asistencia'
  | 'justificaciones';

type FiltroAuditoria =
  | 'todos'
  | 'inconsistencia_detectada'
  | 'requiere_revision'
  | 'no_verificable'
  | 'respaldado';

interface ResultadoFiltrado {
  empleado: string;
  fecha: string;
  origen: string;
  estado: string;
  motivo: string;
}

@Component({
  selector: 'app-auditoria-asistencia',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './auditoriaAsistencia.component.html',
  styleUrl: './auditoriaAsistencia.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditoriaAsistenciaComponent {
  private readonly auditoriaService = inject(AuditoriaAsistenciaService);

  // =====================================================
  // ESTADOS PRINCIPALES
  // =====================================================

  readonly cargando = signal(false);
  readonly error = signal('');
  readonly resultado = signal<ResultadoAuditoria | null>(null);

  readonly reporteConsolidado = signal<File | null>(null);
  readonly asistencia = signal<File | null>(null);
  readonly justificaciones = signal<File | null>(null);

  // =====================================================
  // FILTROS
  // =====================================================

  readonly filtroAuditoria = signal<FiltroAuditoria>('todos');

  // =====================================================
  // SELECCIÓN DE ARCHIVOS
  // =====================================================

  seleccionarArchivo(tipo: TipoArchivo, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;

    if (!archivo) return;

    if (!archivo.name.toLowerCase().endsWith('.xlsx')) {
      this.error.set(
        'Solo se permiten archivos Excel con extensión .xlsx.',
      );
      input.value = '';
      return;
    }

    if (archivo.size > 15 * 1024 * 1024) {
      this.error.set(
        `El archivo ${archivo.name} supera el límite de 15 MB.`,
      );
      input.value = '';
      return;
    }

    this.error.set('');

    if (tipo === 'reporteConsolidado') {
      this.reporteConsolidado.set(archivo);
    } else if (tipo === 'asistencia') {
      this.asistencia.set(archivo);
    } else {
      this.justificaciones.set(archivo);
    }
  }

  // =====================================================
  // ANALIZAR ARCHIVOS
  // =====================================================

  analizar(): void {
    const consolidado = this.reporteConsolidado();
    const libro = this.asistencia();
    const justificaciones = this.justificaciones();

    if (!consolidado || !libro || !justificaciones) {
      this.error.set(
        'Debes seleccionar los tres archivos antes de iniciar el análisis.',
      );
      return;
    }

    this.cargando.set(true);
    this.error.set('');
    this.resultado.set(null);
    this.filtroAuditoria.set('todos');

    this.auditoriaService
      .analizarArchivos(
        consolidado,
        libro,
        justificaciones,
      )
      .subscribe({
        next: (respuesta) => {
          this.resultado.set(respuesta);
          this.cargando.set(false);
        },
        error: (err) => {
          console.error('Error al analizar asistencia:', err);

          this.error.set(
            err?.error?.message ||
              err?.error?.mensaje ||
              'No fue posible procesar los archivos. Verifica los Excel e inténtalo nuevamente.',
          );

          this.cargando.set(false);
        },
      });
  }

  // =====================================================
  // LIMPIAR
  // =====================================================

  limpiar(): void {
    this.reporteConsolidado.set(null);
    this.asistencia.set(null);
    this.justificaciones.set(null);
    this.resultado.set(null);
    this.error.set('');
    this.filtroAuditoria.set('todos');

    document
      .querySelectorAll<HTMLInputElement>('.aa-archivo-input')
      .forEach((input) => {
        input.value = '';
      });
  }

  // =====================================================
  // NOMBRES DE ESTADOS
  // =====================================================

  nombreEstado(estado: string): string {
    const nombres: Record<string, string> = {
      COMPROBANTE_VERIFICADO: 'Comprobante verificado',
      PENDIENTE: 'Pendiente de comprobante',
      VENCIDO: 'Comprobante vencido',
      ARCHIVO_NO_ENCONTRADO: 'Archivo no encontrado',
      SIN_COMPROBANTE: 'Sin comprobante',
      con_respaldo: 'Con respaldo',
      inconsistencia_detectada: 'Inconsistencia detectada',
      requiere_revision: 'Requiere revisión',
      no_verificable: 'No verificable',
      con_justificacion: 'Con justificación',
      coincide: 'Coincide',
    };

    return nombres[estado] ?? estado ?? 'Sin estado';
  }

  // =====================================================
  // INCONSISTENCIAS DE ASISTENCIA
  // =====================================================

  readonly inconsistenciasAsistencia = computed(() =>
    this.resultado()?.auditoriaAsistencia.resultados.filter(
      (item) => item.estado === 'inconsistencia_detectada',
    ) ?? [],
  );

  // =====================================================
  // INCONSISTENCIAS DE LLEGADAS TARDÍAS
  // =====================================================

  readonly inconsistenciasTardias = computed(() =>
    this.resultado()?.auditoriaTardias.resultados.filter(
      (item) => item.estado === 'inconsistencia_detectada',
    ) ?? [],
  );

  // =====================================================
  // CASOS QUE REQUIEREN REVISIÓN
  // =====================================================

  readonly casosRevision = computed(() => {
    const data = this.resultado();

    if (!data) return [];

    const asistencia = data.auditoriaAsistencia.resultados
      .filter(
        (item) =>
          item.estado === 'requiere_revision' ||
          item.estado === 'no_verificable',
      )
      .map((item) => ({
        empleado: item.empleado || 'No identificado',
        fecha: item.fecha || '',
        origen: 'Auditoría de asistencia',
        estado: item.estado,
        motivo: item.motivo || '',
      }));

    const justificaciones = data.cruceJustificaciones.resultados
      .filter(
        (item) =>
          item.estado === 'requiere_revision' ||
          item.estado === 'no_verificable',
      )
      .map((item) => ({
        empleado: item.empleado || 'No identificado',
        fecha: item.fechaInicio || '',
        origen: 'Cruce de justificaciones',
        estado: item.estado,
        motivo: item.motivo || '',
      }));

    const tardias = data.auditoriaTardias.resultados
      .filter((item) => item.estado === 'no_verificable')
      .map((item) => ({
        empleado: item.empleado || item.correo || 'No identificado',
        fecha: item.fecha || '',
        origen: 'Auditoría de llegadas tardías',
        estado: item.estado,
        motivo: item.motivo || '',
      }));

    return [...asistencia, ...justificaciones, ...tardias];
  });

  // =====================================================
  // RESULTADOS GENERALES PARA FILTRAR
  // =====================================================

  readonly resultadosFiltrados = computed<ResultadoFiltrado[]>(() => {
    const data = this.resultado();

    if (!data) return [];

    const registros: ResultadoFiltrado[] = [
      ...data.auditoriaAsistencia.resultados.map((item) => ({
        empleado: item.empleado || 'No identificado',
        fecha: item.fecha || '',
        origen: 'Asistencia',
        estado: item.estado,
        motivo: item.motivo || '',
      })),

      ...data.auditoriaTardias.resultados.map((item) => ({
        empleado: item.empleado || item.correo || 'No identificado',
        fecha: item.fecha || '',
        origen: 'Llegadas tardías',
        estado: item.estado,
        motivo: item.motivo || '',
      })),

      ...data.cruceJustificaciones.resultados.map((item) => ({
        empleado: item.empleado || 'No identificado',
        fecha: item.fechaInicio || '',
        origen: 'Justificaciones',
        estado: item.estado,
        motivo: item.motivo || '',
      })),
    ];

    const filtro = this.filtroAuditoria();

    if (filtro === 'todos') {
      return registros;
    }

    if (filtro === 'respaldado') {
      return registros.filter((item) =>
        [
          'con_respaldo',
          'con_justificacion',
          'coincide',
        ].includes(item.estado),
      );
    }

    return registros.filter(
      (item) => item.estado === filtro,
    );
  });

  // =====================================================
  // EXPORTAR INCONSISTENCIAS Y REVISIONES A EXCEL
  // =====================================================

  async exportarInconsistencias(): Promise<void> {
    const data = this.resultado();

    if (!data) return;

    try {
      const { utils, writeFile } = await import('xlsx');
      const libro = utils.book_new();

      const crearHoja = (
        encabezados: string[],
        filas: unknown[][],
      ) => {
        return utils.aoa_to_sheet([
          encabezados,
          ...(filas.length
            ? filas
            : [['Sin registros para esta categoría']]),
        ]);
      };

      // -------------------------------------------------
      // HOJA 1: INCONSISTENCIAS DE ASISTENCIA
      // -------------------------------------------------

      const hojaAsistencia = crearHoja(
        [
          'Empleado',
          'Fecha',
          'Estado',
          'Permiso',
          'Estado del permiso',
          'Motivo',
        ],
        this.inconsistenciasAsistencia().map((item) => [
          item.empleado,
          item.fecha,
          this.nombreEstado(item.estado),
          item.permiso || '',
          item.estadoPermiso || '',
          item.motivo || '',
        ]),
      );

      // -------------------------------------------------
      // HOJA 2: INCONSISTENCIAS DE LLEGADAS TARDÍAS
      // -------------------------------------------------

      const hojaTardias = crearHoja(
        [
          'Empleado',
          'Correo',
          'Fecha',
          'Hora establecida',
          'Hora reportada',
          'Hora del reloj',
          'Diferencia en minutos',
          'Motivo',
        ],
        this.inconsistenciasTardias().map((item) => [
          item.empleado || '',
          item.correo || '',
          item.fecha || '',
          item.horaEstablecida || '',
          item.horaReportada || '',
          item.horaReloj || '',
          item.diferenciaMinutos ?? '',
          item.motivo || '',
        ]),
      );

      // -------------------------------------------------
      // HOJA 3: CASOS PARA REVISIÓN DE RRHH
      // -------------------------------------------------

      const hojaRevision = crearHoja(
        [
          'Empleado',
          'Fecha',
          'Origen',
          'Estado',
          'Motivo',
        ],
        this.casosRevision().map((item) => [
          item.empleado,
          item.fecha,
          item.origen,
          this.nombreEstado(item.estado),
          item.motivo,
        ]),
      );

      // -------------------------------------------------
      // HOJA 4: COMPROBANTES DE EMERGENCIA
      // -------------------------------------------------

      const hojaEmergencias = crearHoja(
        [
          'ID permiso',
          'Correo institucional',
          'Fecha del permiso',
          'Estado del comprobante',
          'Resultado de auditoría',
          'Archivo encontrado',
          'Fecha límite de entrega',
          'Fecha de entrega',
        ],
        data.auditoriaEmergencias.resultados.map((item) => [
          item.idpermisopersonal,
          item.correo || '',
          item.fecha || '',
          item.estado_comprobante || 'Sin estado',
          this.nombreEstado(item.estadoAuditoria),
          item.archivoExiste ? 'Sí' : 'No',
          item.fecha_limite_comprobante || '',
          item.fecha_entrega_comprobante || '',
        ]),
      );

      utils.book_append_sheet(
        libro,
        hojaAsistencia,
        'Inconsistencias asistencia',
      );

      utils.book_append_sheet(
        libro,
        hojaTardias,
        'Inconsistencias tardias',
      );

      utils.book_append_sheet(
        libro,
        hojaRevision,
        'Revision RRHH',
      );
        utils.book_append_sheet(
        libro,
        hojaEmergencias,
        'Comprobantes emergencia',
      );

      writeFile(
        libro,
        'Auditoria_Asistencia_Inconsistencias.xlsx',
      );
    } catch (error) {
      console.error('Error al exportar auditoría:', error);
      this.error.set(
        'No fue posible generar el archivo Excel de inconsistencias.',
      );
    }
  }
}
