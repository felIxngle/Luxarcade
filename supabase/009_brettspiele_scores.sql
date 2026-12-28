-- Noch nicht ausgeführt (Stand 25.12.2026): vor dem Livegang der 13 neuen Spiele laufen lassen, sonst lehnt submit_score ihre Punkte ab.
-- Nur Ergänzung: bestehende Punkte und Spiele bleiben unverändert. Mehrfaches Ausführen schadet nicht.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.submit_score(text,integer)'::regprocedure);
  if position('''heimlauf''' in d) = 0 then
    if position('''meme''])' in d) = 0 then raise exception 'submit_score sieht anders aus als erwartet, Liste bitte von Hand ergänzen'; end if;
    execute replace(d, '''meme''])', '''meme'',''dame'',''muehle'',''schachnet'',''heimlauf'',''backgammon'',''fuenf'',''flotte'',''domino'',''kalaha'',''leiter'',''bluff'',''wuerfel'',''paarnet''])');
  end if;
end $$;
alter table public.scores drop constraint if exists scores_game_check;
alter table public.scores add constraint scores_game_check check (game = any (array['tetris','snake','breakout','flap','reaction','blocks','match3','g2048','lights','slide','memory','mines','simon','chess','connect4','whack','tapdot','catch','dodge','jump','stack','pong','invaders','balloon','fruit','orbit','gravity','rhythm','knife','cps','aim','stopwatch','maze','lunar','darts','stroop','mathrush','odd','schulte','memgrid','scramble','hangman','compare','quiz','countdots','tictactoe','nim','watersort','flood','hanoi','mastermind','higherlower','pig','rps','sudoku4','typing','arrows','chain','pump','tunnel','guess','popstar','wordle','estimate','colormix','uno','c4net','blitz','sudoku','maumau','blackjack','quizroyale','reversi','tttnet','boxes','lichter','estate','kritzel','schlund','rudelnacht','meme','dame','muehle','schachnet','heimlauf','backgammon','fuenf','flotte','domino','kalaha','leiter','bluff','wuerfel','paarnet']));
