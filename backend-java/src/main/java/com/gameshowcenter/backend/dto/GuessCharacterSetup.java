package com.gameshowcenter.backend.dto;

import lombok.Data;
import lombok.EqualsAndHashCode;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Data
@EqualsAndHashCode(callSuper = true)
public class GuessCharacterSetup extends GameSetup {

    private int roundsPerPlayer;
    private boolean enableTimer = true;
    private int timerSeconds = 30;
    private List<CharacterItemDTO> mediaPool;

    @Data
    public static class CharacterItemDTO {
        private String image;
        private String text;
    }

    @Override
    public void validate(int numPlayers) {
        int required = numPlayers * roundsPerPlayer;
        if (mediaPool == null || mediaPool.size() < required) {
            throw new IllegalArgumentException(
                "Guess Character: Missing images in media pool. At least " + required + " character entries are required."
            );
        }

        Set<String> seenTexts = new HashSet<>();
        for (int i = 0; i < mediaPool.size(); i++) {
            CharacterItemDTO item = mediaPool.get(i);
            if (item == null || item.getImage() == null || item.getImage().trim().isEmpty()) {
                throw new IllegalArgumentException(
                    "Guess Character: Entry #" + (i + 1) + " is missing an image."
                );
            }
            if (item.getText() == null || item.getText().trim().isEmpty()) {
                throw new IllegalArgumentException(
                    "Guess Character: Image #" + (i + 1) + " is missing its identifying text."
                );
            }
            String normalizedText = item.getText().trim().toLowerCase();
            if (!seenTexts.add(normalizedText)) {
                throw new IllegalArgumentException(
                    "Guess Character: Duplicate text '" + item.getText().trim() + "' detected. Two images cannot have the same identifying text."
                );
            }
        }
    }
}
