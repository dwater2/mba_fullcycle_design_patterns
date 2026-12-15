import Presenter from "./presenter/Presenter";

export default interface PresenterFactory {
	create (format?: string): Presenter;
}
