export type ClosedInvoice = {
	idContract: string,
	date: Date,
	amount: number
};

export type InvoiceOutput = {
	date: Date,
	amount: number
};

export default interface InvoiceRepository {
	replacePeriod (month: number, year: number, type: string, invoices: ClosedInvoice[]): Promise<void>;
	list (month: number, year: number, type: string): Promise<InvoiceOutput[]>;
}
