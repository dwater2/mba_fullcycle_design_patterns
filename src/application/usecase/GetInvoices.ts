import InvoiceRepository from "../repository/InvoiceRepository";
import PresenterFactory from "../PresenterFactory";
import Usecase from "./Usecase";

export type GetInvoicesInput = {
	month: number,
	year: number,
	type: string,
	format?: string
};

export default class GetInvoices implements Usecase {

	constructor (
		readonly invoiceRepository: InvoiceRepository,
		readonly presenterFactory: PresenterFactory
	) {
	}

	async execute(input: GetInvoicesInput): Promise<any> {
		const presenter = this.presenterFactory.create(input.format);
		const invoices = await this.invoiceRepository.list(
			Number(input.month),
			Number(input.year),
			input.type
		);
		return presenter.present(invoices);
	}
}
