import PresenterFactoryPort from "../../application/PresenterFactory";
import Presenter from "../../application/presenter/Presenter";
import CsvPresenter from "./CsvPresenter";
import JsonPresenter from "./JsonPresenter";

export default class PresenterFactory implements PresenterFactoryPort {

	create(format?: string): Presenter {
		if (format === undefined || format === null || format === "json") {
			return new JsonPresenter();
		}
		if (format === "csv") {
			return new CsvPresenter();
		}
		throw new Error("Invalid format");
	}
}
