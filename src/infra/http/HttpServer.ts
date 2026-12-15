export default interface HttpServer {
	// callback(params, body, headers, query); query is the HTTP query string and never an Express object.
	on (method: string, url: string, callback: Function): void;
	listen (port: number): void;
}
