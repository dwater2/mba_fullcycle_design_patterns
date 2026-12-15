import axios from "axios";

test("Deve gerar as faturas pela api", async function () {
	const input = {
		month: 1,
		year: 2022,
		type: "cash"
	}
	const response = await axios.post("http://localhost:3000/generate_invoices", input);
	const output = response.data;
	expect(output.at(0)?.date).toBe("2022-01-05T13:00:00.000Z");
	expect(output.at(0)?.amount).toBe(6000);
});

test("Deve fechar, consultar e reprocessar faturas pela api", async function () {
	const close = await axios.post("http://localhost:3000/close_invoicing", {
		month: 1,
		year: 2022,
		type: "accrual"
	});
	expect(close.data.at(0)?.date).toBe("2022-01-01T13:00:00.000Z");
	expect(close.data.at(0)?.amount).toBe(500);

	await axios.post("http://localhost:3000/close_invoicing", {
		month: 1,
		year: 2022,
		type: "accrual"
	});

	const response = await axios.get(
		"http://localhost:3000/invoices?month=1&year=2022&type=accrual"
	);
	expect(response.data).toHaveLength(1);
	expect(response.data.at(0)?.amount).toBe(500);

	const empty = await axios.get(
		"http://localhost:3000/invoices?month=3&year=2023&type=cash"
	);
	expect(empty.data).toEqual([]);
});

test("Deve responder CSV no fechamento e na consulta sem persistir a simulacao", async function () {
	const close = await axios.post("http://localhost:3000/close_invoicing", {
		month: 1,
		year: 2022,
		type: "cash",
		format: "csv"
	});
	expect(close.data).toBe("2022-01-05;6000");

	const invoices = await axios.get(
		"http://localhost:3000/invoices?month=1&year=2022&type=cash&format=csv"
	);
	expect(invoices.data).toBe("2022-01-05;6000");

	const generate = await axios.post("http://localhost:3000/generate_invoices", {
		month: 1,
		year: 2022,
		type: "accrual",
		format: "csv"
	});
	expect(generate.data).toBe("2022-01-01;500");
});
