import { BaseFormCard } from "@/components/base/forms/BaseFormCard";
import BaseFormItem from "@/components/base/forms/BaseFormItem";
import Form from "@/components/base/forms/InternalForm";

const BaseForm = Object.assign(Form, {
	Item: BaseFormItem,
	Card: BaseFormCard,
});

export default BaseForm;
export { BaseFormCard };
