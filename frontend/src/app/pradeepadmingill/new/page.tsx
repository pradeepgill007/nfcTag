import { ClientForm } from '../client-form';
import { saveClient } from '../actions';

export default function NewClientPage() {
  return <ClientForm action={saveClient.bind(null, null)} initial={null} />;
}
