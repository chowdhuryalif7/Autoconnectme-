package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Create
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.MyApplicationTheme

enum class AestheticVibe(
  val displayName: String,
  val primaryColor: Color,
  val onPrimaryColor: Color,
  val secondaryColor: Color,
  val gradientStart: Color,
  val gradientEnd: Color
) {
  COSMIC("Cosmic Twilight", Color(0xFF6366F1), Color.White, Color(0xFF8B5CF6), Color(0xFF1E1B4B), Color(0xFF311042)),
  FOREST("Emerald Forest", Color(0xFF10B981), Color(0xFF022C22), Color(0xFF047857), Color(0xFF022C22), Color(0xFF064E3B)),
  SUNSET("Amber Sunset", Color(0xFFF59E0B), Color(0xFF451A03), Color(0xFFD97706), Color(0xFF451A03), Color(0xFF78350F))
}

data class Quote(val text: String, val author: String)

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      MyApplicationTheme {
        Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
          GreetingDashboard(modifier = Modifier.padding(innerPadding))
        }
      }
    }
  }
}

@Composable
fun GreetingDashboard(modifier: Modifier = Modifier) {
  var userName by remember { mutableStateOf("") }
  var currentVibe by remember { mutableStateOf(AestheticVibe.COSMIC) }
  var quoteIndex by remember { mutableStateOf(0) }

  val quotes = listOf(
    Quote("The best way to predict the future is to invent it.", "Alan Kay"),
    Quote("Simplicity is the ultimate sophistication.", "Leonardo da Vinci"),
    Quote("Code is like humor. When you have to explain it, it’s bad.", "Cory House"),
    Quote("First, solve the problem. Then, write the code.", "John Johnson"),
    Quote("Make it work, make it right, make it fast.", "Kent Beck")
  )

  val activeGradientStart by animateColorAsState(
    targetValue = currentVibe.gradientStart,
    animationSpec = tween(durationMillis = 600)
  )
  val activeGradientEnd by animateColorAsState(
    targetValue = currentVibe.gradientEnd,
    animationSpec = tween(durationMillis = 600)
  )

  val scrollState = rememberScrollState()

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(
        Brush.verticalGradient(
          colors = listOf(activeGradientStart, activeGradientEnd)
        )
      )
  ) {
    Column(
      modifier = Modifier
        .fillMaxSize()
        .verticalScroll(scrollState)
        .then(modifier)
        .padding(24.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
      // Elegant Header
      Spacer(modifier = Modifier.height(16.dp))
      
      Text(
        text = "DEVELOPMENT WORKSPACE",
        color = currentVibe.primaryColor.copy(alpha = 0.9f),
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 2.sp,
        textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth()
      )

      val greetingWord = when (userName.trim()) {
        "" -> "Welcome, Developer!"
        else -> "Hello, ${userName.trim()}!"
      }

      Text(
        text = greetingWord,
        color = Color.White,
        fontSize = 32.sp,
        fontWeight = FontWeight.Light,
        textAlign = TextAlign.Center,
        fontFamily = FontFamily.SansSerif,
        modifier = Modifier
          .fillMaxWidth()
          .padding(vertical = 4.dp)
      )

      Text(
        text = "Your Native Android Jetpack Compose environment is completely set up and ready.",
        color = Color.White.copy(alpha = 0.7f),
        fontSize = 14.sp,
        textAlign = TextAlign.Center,
        modifier = Modifier
          .fillMaxWidth()
          .padding(horizontal = 8.dp)
      )

      Spacer(modifier = Modifier.height(8.dp))

      // 1. Personalization Card
      Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(
          containerColor = Color.White.copy(alpha = 0.08f)
        ),
        border = androidx.compose.foundation.BorderStroke(
          width = 1.dp,
          color = Color.White.copy(alpha = 0.12f)
        )
      ) {
        Column(
          modifier = Modifier.padding(20.dp),
          verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Box(
              modifier = Modifier
                .size(36.dp)
                .clip(CircleShape)
                .background(currentVibe.primaryColor.copy(alpha = 0.2f)),
              contentAlignment = Alignment.Center
            ) {
              Icon(
                imageVector = Icons.Default.Create,
                contentDescription = null,
                tint = currentVibe.primaryColor,
                modifier = Modifier.size(18.dp)
              )
            }
            Text(
              text = "Personalize",
              color = Color.White,
              fontSize = 18.sp,
              fontWeight = FontWeight.Bold
            )
          }

          Text(
            text = "Tell us your name to customize your local onboarding workspace experience.",
            color = Color.White.copy(alpha = 0.7f),
            fontSize = 13.sp
          )

          OutlinedTextField(
            value = userName,
            onValueChange = { userName = it },
            label = { Text("Enter your name") },
            colors = TextFieldDefaults.colors(
              focusedContainerColor = Color.Transparent,
              unfocusedContainerColor = Color.Transparent,
              disabledContainerColor = Color.Transparent,
              focusedTextColor = Color.White,
              unfocusedTextColor = Color.White,
              focusedLabelColor = currentVibe.primaryColor,
              unfocusedLabelColor = Color.White.copy(alpha = 0.5f),
              focusedIndicatorColor = currentVibe.primaryColor,
              unfocusedIndicatorColor = Color.White.copy(alpha = 0.2f)
            ),
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            shape = RoundedCornerShape(12.dp)
          )
        }
      }

      // 2. Vibe Selector
      Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(
          containerColor = Color.White.copy(alpha = 0.08f)
        ),
        border = androidx.compose.foundation.BorderStroke(
          width = 1.dp,
          color = Color.White.copy(alpha = 0.12f)
        )
      ) {
        Column(
          modifier = Modifier.padding(20.dp),
          verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Box(
              modifier = Modifier
                .size(36.dp)
                .clip(CircleShape)
                .background(currentVibe.primaryColor.copy(alpha = 0.2f)),
              contentAlignment = Alignment.Center
            ) {
              Icon(
                imageVector = Icons.Default.Star,
                contentDescription = null,
                tint = currentVibe.primaryColor,
                modifier = Modifier.size(18.dp)
              )
            }
            Text(
              text = "Choose Your Vibe",
              color = Color.White,
              fontSize = 18.sp,
              fontWeight = FontWeight.Bold
            )
          }

          Text(
            text = "Switch between bespoke background color presets to alter the application's mood instantly.",
            color = Color.White.copy(alpha = 0.7f),
            fontSize = 13.sp
          )

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            AestheticVibe.entries.forEach { vibe ->
              val isSelected = currentVibe == vibe
              Box(
                modifier = Modifier
                  .weight(1f)
                  .clip(RoundedCornerShape(12.dp))
                  .background(if (isSelected) vibe.primaryColor else Color.White.copy(alpha = 0.05f))
                  .border(
                    width = 1.dp,
                    color = if (isSelected) Color.White else Color.Transparent,
                    shape = RoundedCornerShape(12.dp)
                  )
                  .clickable { currentVibe = vibe }
                  .padding(vertical = 12.dp),
                contentAlignment = Alignment.Center
              ) {
                Text(
                  text = vibe.displayName.split(" ")[1],
                  color = if (isSelected) vibe.onPrimaryColor else Color.White,
                  fontSize = 13.sp,
                  fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                )
              }
            }
          }
        }
      }

      // 3. Inspirational Quote Wheel
      Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(
          containerColor = Color.White.copy(alpha = 0.08f)
        ),
        border = androidx.compose.foundation.BorderStroke(
          width = 1.dp,
          color = Color.White.copy(alpha = 0.12f)
        )
      ) {
        Column(
          modifier = Modifier.padding(20.dp),
          verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Box(
              modifier = Modifier
                .size(36.dp)
                .clip(CircleShape)
                .background(currentVibe.primaryColor.copy(alpha = 0.2f)),
              contentAlignment = Alignment.Center
            ) {
              Icon(
                imageVector = Icons.Default.Favorite,
                contentDescription = null,
                tint = currentVibe.primaryColor,
                modifier = Modifier.size(18.dp)
              )
            }
            Text(
              text = "Developer Wisdom",
              color = Color.White,
              fontSize = 18.sp,
              fontWeight = FontWeight.Bold
            )
          }

          Column(
            modifier = Modifier
              .fillMaxWidth()
              .background(Color.Black.copy(alpha = 0.15f), RoundedCornerShape(12.dp))
              .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Text(
              text = "\"${quotes[quoteIndex].text}\"",
              color = Color.White,
              fontSize = 15.sp,
              fontWeight = FontWeight.Medium,
              fontFamily = FontFamily.Serif
            )
            Text(
              text = "— ${quotes[quoteIndex].author}",
              color = currentVibe.primaryColor,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              modifier = Modifier.fillMaxWidth(),
              textAlign = TextAlign.End
            )
          }

          Button(
            onClick = {
              quoteIndex = (quoteIndex + 1) % quotes.size
            },
            colors = ButtonDefaults.buttonColors(
              containerColor = currentVibe.primaryColor,
              contentColor = Color.White
            ),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Icon(
              imageVector = Icons.Default.Refresh,
              contentDescription = null,
              modifier = Modifier.size(16.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(text = "Next Dev Wisdom Quote")
          }
        }
      }

      // 4. Quick Starter Tips Card
      Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(
          containerColor = Color.White.copy(alpha = 0.08f)
        ),
        border = androidx.compose.foundation.BorderStroke(
          width = 1.dp,
          color = Color.White.copy(alpha = 0.12f)
        )
      ) {
        Column(
          modifier = Modifier.padding(20.dp),
          verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Box(
              modifier = Modifier
                .size(36.dp)
                .clip(CircleShape)
                .background(currentVibe.primaryColor.copy(alpha = 0.2f)),
              contentAlignment = Alignment.Center
            ) {
              Icon(
                imageVector = Icons.Default.Info,
                contentDescription = null,
                tint = currentVibe.primaryColor,
                modifier = Modifier.size(18.dp)
              )
            }
            Text(
              text = "Quick Sandbox Tips",
              color = Color.White,
              fontSize = 18.sp,
              fontWeight = FontWeight.Bold
            )
          }

          Text(
            text = "Here are top commands and components pre-installed in your environment:",
            color = Color.White.copy(alpha = 0.7f),
            fontSize = 13.sp
          )

          HorizontalDivider(color = Color.White.copy(alpha = 0.1f))

          BulletItem(text = "Use Material 3 library directly with standard Compose components")
          BulletItem(text = "Room database is fully available in the package dependencies")
          BulletItem(text = "Secrets are automatically loaded from your defined .env key settings")
          BulletItem(text = "Hot-reloading is wired with the Android emulator view")
        }
      }

      Spacer(modifier = Modifier.height(24.dp))
    }
  }
}

@Composable
fun BulletItem(text: String) {
  Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.spacedBy(10.dp),
    verticalAlignment = Alignment.Top
  ) {
    Icon(
      imageVector = Icons.Default.Check,
      contentDescription = null,
      tint = Color(0xFF10B981),
      modifier = Modifier
        .size(16.dp)
        .padding(top = 2.dp)
    )
    Text(
      text = text,
      color = Color.White.copy(alpha = 0.8f),
      fontSize = 13.sp
    )
  }
}

@Preview(showBackground = true)
@Composable
fun GreetingDashboardPreview() {
  MyApplicationTheme {
    GreetingDashboard()
  }
}
