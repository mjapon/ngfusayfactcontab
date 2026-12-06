import {Component, Input, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {CreditoService} from '../../../../services/credito.service';
import {FechasService} from '../../../../services/fechas.service';
import {DomService} from '../../../../services/dom.service';
import {TableLazyLoadEvent} from 'primeng/table';
import {ExcelUtilService} from '../../../../services/utils/excelutil.service';
import {ExportgridService} from '../../../../services/exportgrid.service';
import {SwalService} from '../../../../services/swal.service';
import {MenuItem} from 'primeng/api';
import {PersonaService} from '../../../../services/persona.service';

@Component({
    selector: 'app-cuentasxcp',
    templateUrl: './cuentasxcp.component.html',
    styleUrls: ['./cuentaxcp.component.scss']
})
export class CuentasxcpComponent implements OnInit {
    @Input() tipo: number;
    title: any;
    titleCreateButton = '';
    filtro: string;
    isLoading: boolean;
    grid: any = {};
    selectedItem: any;
    isShowDetallesFactura: boolean;
    codFacturaSel: number;
    form: any;
    previustimer: any = 0;
    totales: any;
    isShowDetallesCred: boolean;
    credsel: any;
    totalRecords = 0;
    rows = 12;
    page = 0;
    tipopago = 1; // 0-todos, 1-con saldo pendiente, 2-pagados en su totalidad
    tipospagos = [];
    isDownloading = false;
    isShowCreateModal = false;
    createStep = 0;
    codrefCreate = 0;
    referenteSeleccionado: any = null;
    showNuevoReferente = false;
    formautoref: any = {};
    createSteps: MenuItem[] = [
        {label: 'Datos del referente'},
        {label: 'Datos de la cuenta por cobrar', disabled: true}
    ];
    protected readonly Math = Math;

    constructor(private creditoService: CreditoService,
                private fechasservice: FechasService,
                private excelService: ExcelUtilService,
                private gridService: ExportgridService,
                private swalService: SwalService,
                private personaService: PersonaService,
                private domService: DomService,
                private route: ActivatedRoute) {
        
        this.tipospagos = this.creditoService.getTiposPagos();
    }

    ngOnInit(): void {
        this.title = 'Cuentas por cobrar';
        this.titleCreateButton = 'Crear cuenta por cobrar';        
        if (this.tipo === 2) {
            this.title = 'Cuentas por pagar';
            this.titleCreateButton = 'Crear cuenta por pagar';
            this.createSteps[1].label = 'Datos de la cuenta por pagar';
        }
        this.filtro = '';
        this.isLoading = true;
        this.grid = {};
        this.isShowDetallesFactura = false;
        const hasta = '';
        const desde = '';
        this.form = {desde, hasta};
        this.domService.setFocusTm('buscaInput', 500);
        this.listar();
    }

    onRowSelect($event: any) {

    }

    onUnRowSelect($event: any) {

    }

    ondesdechange() {

    }

    onhastachange() {

    }

    filtroDelayFn(context) {
        context.page = 0;
        context.listar();
    }

    doFilter() {
        this.previustimer = this.domService.delayKeyup(this.filtroDelayFn, 500, this.previustimer, this);
    }

    onTipoBusquedaChange() {
        this.listar();
    }


    listar() {
        this.isLoading = true;
        const fechas = this.fechasservice.getDateFilters(this.form);
        this.creditoService.listarGrid(this.tipo, fechas.desde, fechas.hasta, this.filtro, this.rows, this.page, this.tipopago).subscribe(res => {
            if (res.status === 200) {
                this.grid = res.grid;
                if (this.grid.totales) {
                    this.totales = this.grid.totales;
                }
                if (this.grid.count) {
                    this.totalRecords = this.grid.count;
                } else if (this.page === 0) {
                    this.totalRecords = 0;
                }
            }
            this.isLoading = false;
        });
    }

    closeDetFact() {
        this.isShowDetallesFactura = false;
    }

    verRow(rowData) {
        this.credsel = rowData;
        this.isShowDetallesCred = true;
    }

    hideDetCredito() {
        this.isShowDetallesCred = false;
    }

    onDeudasChange($event: any) {
        this.listar();
    }

    showCreateModal() {
        this.codrefCreate = 0;
        this.referenteSeleccionado = null;
        this.createStep = 0;
        this.setAccountStepEnabled(false);
        this.showNuevoReferente = false;
        this.formautoref = {};
        this.isShowCreateModal = true;
    }

    onStepChange(step: number) {
        if (step === 1 && !this.codrefCreate) {
            return;
        }

        this.createStep = step;
    }

    onReferenteSeleccionado(referente: any) {
        if (!referente || !referente.per_id) {
            return;
        }

        this.codrefCreate = referente.per_id;
        this.referenteSeleccionado = referente;
        this.setAccountStepEnabled(true);
        this.onStepChange(1);
        this.showNuevoReferente = true;
    }

    onReferenteLimpiado() {
        this.codrefCreate = 0;
        this.referenteSeleccionado = null;
        this.setAccountStepEnabled(false);
    }

    mostrarNuevoReferente() {
        this.codrefCreate = 0;
        this.referenteSeleccionado = null;
        this.setAccountStepEnabled(false);
        this.showNuevoReferente = true;
    }

    onReferenteSaved(codref: number) {
        if (!codref) {
            this.swalService.fireToastError('No se pudo identificar el referente guardado');
            return;
        }

        this.personaService.buscarPorCodfull(codref).subscribe(res => {
            if (res.status !== 200 || !res.persona) {
                this.swalService.fireToastError('No se pudieron cargar los datos del referente guardado');
                return;
            }

            this.codrefCreate = codref;
            this.referenteSeleccionado = res.persona;
            this.setAccountStepEnabled(true);
            this.onStepChange(1);
        }, () => {
            this.swalService.fireToastError('No se pudieron cargar los datos del referente guardado');
        });
    }

    get nombreReferenteSeleccionado(): string {
        if (!this.referenteSeleccionado) {
            return '';
        }

        return this.referenteSeleccionado.nomapel ||
            [this.referenteSeleccionado.per_nombres, this.referenteSeleccionado.per_apellidos]
                .filter(Boolean).join(' ');
    }

    private setAccountStepEnabled(enabled: boolean) {
        this.createSteps = this.createSteps.map((step, index) =>
            index === 1 ? {...step, disabled: !enabled} : step);
    }

    onCuentaCreada() {
        this.isShowCreateModal = false;
        this.listar();
    }

    closeCreateModal() {
        this.isShowCreateModal = false;
    }

    clear() {
        this.filtro = '';
        this.doFilter();
    }

    doLazyLoad($event: TableLazyLoadEvent) {
        if (this.form) {
            this.page = $event.first;
            this.listar();
        }
    }

    getBodyToExport(griddata: any) {
        const cols = griddata.cols;
        const totales = {};
        cols.forEach(col => {
            let value = '';
            const field = col.field;
            if (field === 'referente') {
                value = 'TOTALES:';
            } else if (field === 'dt_valor') {
                value = griddata.totales.credito;
            } else if (field === 'cre_saldopen') {
                value = griddata.totales.saldopend;
            }
            totales[field] = value;
        });

        return {
            title: this.title,
            columns: cols,
            data: griddata.data,
            totals: totales
        };
    }


    exportDataToPdf(griddata: any, self: any) {
        self.gridService.exportListPDF(self.getBodyToExport(griddata))
            .subscribe((res: ArrayBuffer) => {
                self.gridService.viewPdf(res);
            });
    }

    exportDataToExcel(griddata: any, self: any) {
        self.gridService.exportListExcel(self.getBodyToExport(griddata))
            .subscribe((res: Blob) => {
                self.excelService.downloadExcelFile(res, 'listado', true);
            });
    }

    loadDataToExport(fhthen: any) {
        this.isDownloading = false;
        const mxreport = this.grid.mxrexport || 1000;
        if (this.totalRecords <= this.grid.mxrexport) {
            this.isDownloading = true;
            const fechas = this.fechasservice.getDateFilters(this.form);
            this.creditoService.listarGridForExport(this.tipo, fechas.desde, fechas.hasta, this.filtro, this.tipopago).subscribe(res => {
                this.isDownloading = false;
                if (res.status === 200) {
                    fhthen(res.grid, this);
                    this.isDownloading = false;
                }
            });
        } else {
            this.swalService.fireToastError('Puede descargar un máximo de ' + mxreport +
                ' filas, favor ingrese mas filtros de búsqueda');
        }
    }

    exportToPdf() {
        this.loadDataToExport(this.exportDataToPdf);
    }

    exportToExcel() {
        this.loadDataToExport(this.exportDataToExcel);
    }
}
