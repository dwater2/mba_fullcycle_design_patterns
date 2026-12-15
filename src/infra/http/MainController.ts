import HttpServer from "./HttpServer";
import Usecase from "../../application/usecase/Usecase";

export default class MainController {

	constructor (
		readonly httpServer: HttpServer,
		readonly usecase: Usecase,
		readonly closeInvoicing?: Usecase,
		readonly getInvoices?: Usecase
	) {
		httpServer.on("post", "/generate_invoices", async function (params: any, body: any, headers: any) {
			const input = body;
			body.userAgent = headers["user-agent"];
			body.host = headers.host;
			return usecase.execute(input);
		});

		if (closeInvoicing) {
			httpServer.on("post", "/close_invoicing", async function (params: any, body: any, headers: any) {
				const input = body;
				input.userAgent = headers["user-agent"];
				input.host = headers.host;
				return closeInvoicing.execute(input);
			});
		}

		if (getInvoices) {
			httpServer.on("get", "/invoices", async function (params: any, body: any, headers: any, query: any) {
				return getInvoices.execute(query);
			});
		}
	}
}
