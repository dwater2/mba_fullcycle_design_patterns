import ContractRepository from "../repository/ContractRepository";
import Usecase from "./Usecase";
import PresenterFactory from "../PresenterFactory";
import Mediator from "../Mediator";
import Presenter from "../presenter/Presenter";
import InvoiceGenerationFactory from "../../domain/InvoiceGenerationFactory";

export default class GenerateInvoices implements Usecase {

	constructor (
		readonly contractRepository: ContractRepository,
		readonly presenterFactoryOrPresenter: PresenterFactory | Presenter,
		readonly mediator?: Mediator
	) {
	}

	async execute (input: Input): Promise<any> {
		const presenterSource: any = this.presenterFactoryOrPresenter;
		const presenter: Presenter = !presenterSource
			? { present: (output: any[]) => output }
			: typeof presenterSource.create === "function"
			? presenterSource.create(input.format)
			: presenterSource;
		InvoiceGenerationFactory.create(input.type);
		const output: Output[] = [];
		const contracts = await this.contractRepository.list();
		for (const contract of contracts) {
			const invoices = contract.generateInvoices(input.month, input.year, input.type);
			for (const invoice of invoices) {
				output.push({ date: invoice.date, amount: invoice.amount });
			}
		}
		if (this.mediator) {
			await this.mediator.publish("InvoicesGenerated", output);
		}
		return presenter.present(output);
	}
}

type Input = {
	month: number,
	year: number,
	type: string,
	format?: string
}

export type Output = {
	date: Date,
	amount: number
}
