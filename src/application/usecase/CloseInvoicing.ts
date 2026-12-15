import Mediator from "../Mediator";
import ContractRepository from "../repository/ContractRepository";
import InvoiceRepository, { ClosedInvoice, InvoiceOutput } from "../repository/InvoiceRepository";
import PresenterFactory from "../PresenterFactory";
import Usecase from "./Usecase";
import InvoiceGenerationFactory from "../../domain/InvoiceGenerationFactory";

export type CloseInvoicingInput = {
	month: number,
	year: number,
	type: string,
	format?: string
};

export default class CloseInvoicing implements Usecase {

	constructor (
		readonly contractRepository: ContractRepository,
		readonly invoiceRepository: InvoiceRepository,
		readonly presenterFactory: PresenterFactory,
		readonly mediator: Mediator
	) {
	}

	async execute(input: CloseInvoicingInput): Promise<any> {
		const presenter = this.presenterFactory.create(input.format);
		InvoiceGenerationFactory.create(input.type);
		const contracts = await this.contractRepository.list();
		const invoicesToPersist: ClosedInvoice[] = [];
		const output: InvoiceOutput[] = [];

		for (const contract of contracts) {
			const invoices = contract.generateInvoices(input.month, input.year, input.type);
			for (const invoice of invoices) {
				invoicesToPersist.push({
					idContract: contract.idContract,
					date: invoice.date,
					amount: invoice.amount
				});
				output.push({ date: invoice.date, amount: invoice.amount });
			}
		}

		await this.invoiceRepository.replacePeriod(input.month, input.year, input.type, invoicesToPersist);
		const total = output.reduce((sum, invoice) => sum + invoice.amount, 0);
		await this.mediator.publish("InvoicesClosed", {
			month: input.month,
			year: input.year,
			type: input.type,
			invoices: output.length,
			total
		});
		return presenter.present(output);
	}
}
