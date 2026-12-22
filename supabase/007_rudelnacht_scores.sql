-- Rudelnacht (rudelnacht) in die Bestenliste aufnehmen. NOCH NICHT AUSGEFÜHRT (Stand Anlage der Datei).
-- submit_score nimmt nur Spiele aus einer festen Liste an; ohne 'rudelnacht' antwortet die Funktion mit 'invalid'.
-- Diese Fassung ist gegenüber 006_schlund_scores.sql bis auf 'rudelnacht' unverändert.
create or replace function public.submit_score(p_game text, p_score integer)
 returns text
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  uid uuid := auth.uid();
  nm text; best int;
begin
  if uid is null then return 'login'; end if;
  if p_game is null or p_score is null or p_score <= 0 or p_score > 1000000 then return 'invalid'; end if;
  if not (p_game = any (array['tetris','snake','breakout','flap','reaction','blocks','match3','g2048','lights','slide','memory','mines','simon','chess','connect4','whack','tapdot','catch','dodge','jump','stack','pong','invaders','balloon','fruit','orbit','gravity','rhythm','knife','cps','aim','stopwatch','maze','lunar','darts','stroop','mathrush','odd','schulte','memgrid','scramble','hangman','compare','quiz','countdots','tictactoe','nim','watersort','flood','hanoi','mastermind','higherlower','pig','rps','sudoku4','typing','arrows','chain','pump','tunnel','guess','popstar','wordle','estimate','colormix','uno','c4net','blitz','sudoku','maumau','blackjack','quizroyale','reversi','tttnet','boxes','lichter','estate','kritzel','schlund','rudelnacht'])) then return 'invalid'; end if;
  select public.clean_name(raw_app_meta_data ->> 'username') into nm from auth.users where id = uid;
  if nm is null or nm = '' then return 'login'; end if;
  if exists (select 1 from public.scores where user_id = uid and created_at > now() - interval '3 seconds') then return 'rate'; end if;
  if (select count(*) from public.scores where user_id = uid and created_at > now() - interval '1 hour') >= 120 then return 'rate'; end if;
  select max(score) into best from public.scores where user_id = uid and game = p_game;
  if best is not null and best >= p_score then return 'kept'; end if;
  insert into public.scores (user_id, game, score, display_name, avatar_url) values (uid, p_game, p_score, nm, null);
  return 'saved';
end $function$;
