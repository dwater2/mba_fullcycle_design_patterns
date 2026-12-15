import CloseInvoicing from "../src/application/usecase/CloseInvoicing";
import ContractDatabaseRepository from "../src/infra/repository/ContractDatabaseRepository";
import InvoiceDatabaseRepository from "../src/infra/repository/InvoiceDatabaseRepository";
import DatabaseConnection from "../src/infra/database/DatabaseConnection";
import PgPromiseAdapter from "../src/infra/database/PgPromiseAdapter";
import PresenterFactory from "../src/infra/presenter/PresenterFactory";
import Mediator from "../src/infra/mediator/Mediator";

let connection: DatabaseConnection;

beforeEach(() => {
	connection = new PgPromiseAdapter();
});

test("A factory resolve os presenters e rejeita formato invalido", () => {
	const factory = new PresenterFactory();
	expect(factory.create().constructor.name).toBe("JsonPresenter");
	expect(factory.create("json").constructor.name).toBe("JsonPresenter");
	expect(factory.create("csv").constructor.name).toBe("CsvPresenter");
	expect(() => factory.create("xml")).toThrow("Invalid format");
	expect(() => factory.create("")).toThrow("Invalid format");
});

test("Deve rejeitar regime desconhecido antes de persistir", async () => {
	const contractRepository = new ContractDatabaseRepository(connection);
	const invoiceRepository = new InvoiceDatabaseRepository(connection);
	const closeInvoicing = new CloseInvoicing(
		contractRepository,
		invoiceRepository,
		new PresenterFactory(),
		new Mediator()
	);

	await expect(closeInvoicing.execute({
		month: 1,
		year: 2022,
		type: "unknown"
	})).rejects.toThrow("Invalid type");
});

test("Deve remover fechamentos anteriores quando um periodo nao gera faturas", async () => {
	const contractRepository = new ContractDatabaseRepository(connection);
	const invoiceRepository = new InvoiceDatabaseRepository(connection);
	const closeInvoicing = new CloseInvoicing(
		contractRepository,
		invoiceRepository,
		new PresenterFactory(),
		new Mediator()
	);

	await invoiceRepository.replacePeriod(3, 2023, "cash", [{
		idContract: "4224a279-c162-4283-86f5-1095f559b08c",
		date: new Date("2023-03-05T13:00:00Z"),
		amount: 6000
	}]);
	const output = await closeInvoicing.execute({ month: 3, year: 2023, type: "cash" });

	expect(output).toEqual([]);
	expect(await invoiceRepository.list(3, 2023, "cash")).toEqual([]);
});

test("Deve publicar resumo InvoicesClosed apos o fechamento", async () => {
	const contractRepository = new ContractDatabaseRepository(connection);
	const invoiceRepository = new InvoiceDatabaseRepository(connection);
	const mediator = new Mediator();
	let event: any;
	mediator.on("InvoicesClosed", async (data: any) => {
		event = data;
	});
	const closeInvoicing = new CloseInvoicing(
		contractRepository,
		invoiceRepository,
		new PresenterFactory(),
		mediator
	);

	await closeInvoicing.execute({ month: 1, year: 2022, type: "accrual" });

	expect(event).toEqual({
		month: 1,
		year: 2022,
		type: "accrual",
		invoices: 1,
		total: 500
	});
});

test("Deve fechar accrual 01/2022 e permitir reprocessamento substitutivo", async () => {
	const contractRepository = new ContractDatabaseRepository(connection);
	const invoiceRepository = new InvoiceDatabaseRepository(connection);
	const closeInvoicing = new CloseInvoicing(
		contractRepository,
		invoiceRepository,
		new PresenterFactory(),
		new Mediator()
	);

	await closeInvoicing.execute({ month: 1, year: 2022, type: "accrual" });
	await closeInvoicing.execute({ month: 1, year: 2022, type: "accrual" });

	const invoices = await invoiceRepository.list(1, 2022, "accrual");
	expect(invoices).toHaveLength(1);
	expect(invoices[0].date).toEqual(new Date("2022-01-01T13:00:00Z"));
	expect(invoices[0].amount).toBe(500);
});

test("Deve retornar CSV no fechamento", async () => {
	const contractRepository = new ContractDatabaseRepository(connection);
	const invoiceRepository = new InvoiceDatabaseRepository(connection);
	const closeInvoicing = new CloseInvoicing(
		contractRepository,
		invoiceRepository,
		new PresenterFactory(),
		new Mediator()
	);

	const output = await closeInvoicing.execute({
		month: 1,
		year: 2022,
		type: "cash",
		format: "csv"
	});
	expect(output).toBe("2022-01-05;6000");
});

test("Deve desfazer todo o lote e preservar o fechamento anterior em caso de falha", async () => {
	const invoiceRepository = new InvoiceDatabaseRepository(connection);

	await invoiceRepository.replacePeriod(1, 2022, "accrual", [{
		idContract: "4224a279-c162-4283-86f5-1095f559b08c",
		date: new Date("2022-01-01T13:00:00Z"),
		amount: 500
	}]);

	await expect(invoiceRepository.replacePeriod(1, 2022, "accrual", [
		{
			idContract: "4224a279-c162-4283-86f5-1095f559b08c",
			date: new Date("2022-02-01T13:00:00Z"),
			amount: 500
		},
		{
			idContract: "00000000-0000-0000-0000-000000000000",
			date: new Date("2022-03-01T13:00:00Z"),
			amount: 500
		}
	])).rejects.toBeDefined();

	const previousInvoices = await invoiceRepository.list(1, 2022, "accrual");
	expect(previousInvoices).toHaveLength(1);
	expect(previousInvoices[0].date).toEqual(new Date("2022-01-01T13:00:00Z"));
	expect(previousInvoices[0].amount).toBe(500);
});

afterEach(async () => {
	await connection.close();
});
