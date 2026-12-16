-- Die Bestenliste (View mit security_invoker) ruft is_pro() auf. Ohne EXECUTE scheitert jede Abfrage mit 401.
-- is_pro verrät nur, ob jemand Pro ist – das zeigt die Bestenliste ohnehin als Abzeichen.
grant execute on function public.is_pro(uuid) to anon, authenticated;
